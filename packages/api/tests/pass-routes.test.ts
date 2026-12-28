import {
  entitlementSnapshotSchema,
  memoryEntitlementStore,
  MS_PER_DAY,
  signPaddleWebhook,
} from "@streetthai/entitlements";
import { createWideEventLogger } from "@streetthai/logging";
import { expect, test } from "vitest";
import {
  createFakePaddle,
  createPassKeeper,
  createTestApi,
  type OutgoingEmail,
  type PaddleSubscriptions,
} from "../index.ts";

const start = Date.UTC(2026, 11, 27, 11, 45);
const agreement = {
  hasAgreed: true,
  freeDays: 7,
  legalTextDate: "28 Dec 2026",
  timeZone: "Asia/Bangkok",
};

interface ShopOptions {
  readonly isOffered?: boolean;
  readonly hasKeeper?: boolean;
}

async function openShop({ isOffered = true, hasKeeper = true }: ShopOptions = {}) {
  let nowMs = start;
  const now = () => new Date(nowMs);
  const emails: OutgoingEmail[] = [];
  const emailSender = { send: async (email: OutgoingEmail) => void emails.push(email) };
  const entitlements = memoryEntitlementStore();
  const paddle = createFakePaddle({ now });
  const asked: Parameters<PaddleSubscriptions["createCheckout"]>[] = [];
  const logger = createWideEventLogger({ now, write: () => {} });
  const pass = createPassKeeper({
    now,
    logger,
    store: entitlements,
    paddle: paddle.api,
    place: "staging",
    emailSender,
    emailFrom: "a@streetthai.test",
    alarmTo: "support@streetthai.test",
    appUrl: "https://streetthai.test",
    emailOf: async () => "sam@example.com",
  });
  const app = createTestApi({
    now,
    logger,
    entitlements,
    auth: { emailSender },
    pass: {
      isOffered,
      paddle: {
        ...paddle.api,
        createCheckout: async (...args) => {
          asked.push(args);
          return paddle.api.createCheckout(...args);
        },
      },
      keeper: hasKeeper ? { place: "staging", pass, wake: () => {} } : null,
    },
  });
  const call = (path: string, body?: object, token = "", method = "POST") =>
    app.handle(
      new Request(`http://localhost/api/v1${path}`, {
        method,
        headers: {
          "content-type": "application/json",
          ...(token === "" ? {} : { authorization: `Bearer ${token}` }),
        },
        ...(method === "GET" ? {} : { body: JSON.stringify(body ?? {}) }),
      }),
    );
  const email = "sam@example.com";
  await call("/auth/email-otp/send-verification-otp", { email, type: "sign-in" });
  const otp = emails.at(-1)?.text.match(/\b(\d{6})\b/)?.[1] ?? "";
  const signedIn = await call("/auth/sign-in/email-otp", { email, otp });
  const token = signedIn.headers.get("set-auth-token") ?? "";
  emails.length = 0;
  return {
    paddle,
    asked,
    emails,
    call,
    post: (path: string, body?: object) => call(path, body, token),
    snapshot: async () =>
      entitlementSnapshotSchema.parse(
        await (await call("/learner/entitlement", undefined, token, "GET")).json(),
      ),
    goTo: (ms: number) => {
      nowMs = ms;
    },
    async start() {
      const response = await call("/learner/pass/checkout", agreement, token);
      const { transactionId } = await response.json();
      const subscriptionId = paddle.finishCheckout(String(transactionId));
      await sendAll();
      return subscriptionId;
    },
    sendAll,
    async learnerId() {
      const me: unknown = await (await call("/learner/me", undefined, token, "GET")).json();
      return String(Object(me).learnerId);
    },
  };

  async function sendAll() {
    for (const rawBody of paddle.messages) {
      const signature = signPaddleWebhook({
        rawBody,
        secret: "pdl_ntfset_test_secret",
        timestampSeconds: Math.floor(nowMs / 1000),
      });
      await app.handle(
        new Request("http://localhost/api/v1/webhooks/paddle", {
          method: "POST",
          headers: { "paddle-signature": signature },
          body: rawBody,
        }),
      );
    }
  }
}

test("nobody who is not signed in can start, cancel or change anything", async () => {
  const { call } = await openShop();
  for (const path of ["checkout", "cancel", "turn-on-again", "card"]) {
    expect((await call(`/learner/pass/${path}`, agreement)).status).toBe(401);
  }
});

test("a checkout takes the free days from the server and nothing else from the page", async () => {
  const { post, asked } = await openShop();
  const cheeky = {
    ...agreement,
    amount: "1",
    currency: "THB",
    place: "production",
    learnerId: "somebody-else",
    price: { unit_price: { amount: "1" } },
  };
  expect((await post("/learner/pass/checkout", cheeky)).status).toBe(200);
  expect((await post("/learner/pass/checkout", { ...agreement, freeDays: 90 })).status).toBe(409);
  expect((await post("/learner/pass/checkout", { ...agreement, hasAgreed: false })).status).toBe(
    422,
  );

  expect(asked).toHaveLength(1);
  expect(asked[0]?.[1]).toBe(7);
  expect(asked[0]?.[0]).toMatchObject({ place: "staging", timeZone: "Asia/Bangkok" });
  expect(asked[0]?.[0].learnerId).not.toBe("somebody-else");
  expect(Object.keys(asked[0]?.[0] ?? {}).toSorted()).toEqual([
    "art16mConsentedAt",
    "learnerId",
    "legalTextDate",
    "place",
    "timeZone",
  ]);
});

test("the pages hear each state, and the free days have no Offline Allowance", async () => {
  const { start: begin, snapshot, post, goTo, paddle, sendAll, emails } = await openShop();
  expect(await snapshot()).toMatchObject({ status: "free", pass: null, freeDays: 7 });

  await begin();
  const firstPayment = new Date(start + 7 * MS_PER_DAY);
  expect(emails).toHaveLength(1);
  expect(await snapshot()).toMatchObject({
    status: "subscription",
    offlineAllowanceDays: 0,
    freeDays: 0,
    pass: { phase: "free_days", endsAt: firstPayment.toISOString(), isCancelled: false },
  });
  expect((await post("/learner/pass/checkout", { ...agreement, freeDays: 0 })).status).toBe(409);

  const cancelled = await post("/learner/pass/cancel");
  expect(await cancelled.json()).toMatchObject({ pass: { isCancelled: true } });
  const onAgain = await post("/learner/pass/turn-on-again");
  expect(await onAgain.json()).toMatchObject({ pass: { isCancelled: false } });

  goTo(firstPayment.getTime());
  paddle.bill();
  await sendAll();
  expect(await snapshot()).toMatchObject({
    status: "subscription",
    offlineAllowanceDays: 7,
    pass: { phase: "paid", endsAt: new Date(start + 37 * MS_PER_DAY).toISOString() },
  });
});

test("the Pass stays open for the hour of a payment, and then the server asks Paddle before it locks", async () => {
  const { start: begin, snapshot, goTo, paddle } = await openShop();
  await begin();
  const paysAt = start + 7 * MS_PER_DAY;
  goTo(paysAt + 30 * 60_000);
  expect(await snapshot()).toMatchObject({
    status: "subscription",
    expiresAt: new Date(paysAt + 60 * 60_000).toISOString(),
    pass: { endsAt: new Date(paysAt).toISOString() },
  });

  paddle.bill();
  goTo(paysAt + 2 * 60 * 60_000);
  expect(await snapshot()).toMatchObject({ status: "subscription", pass: { phase: "paid" } });
});

test("after a cancel the Pass locks at its hour, without the hour more", async () => {
  const { start: begin, snapshot, post, goTo } = await openShop();
  await begin();
  await post("/learner/pass/cancel");
  const endsAt = start + 7 * MS_PER_DAY;
  goTo(endsAt - 1);
  expect((await snapshot()).status).toBe("subscription");
  goTo(endsAt);
  expect(await snapshot()).toMatchObject({
    status: "free",
    passEndedAt: new Date(endsAt).toISOString(),
  });
});

test("a refused permission answers an error, and the page still shows no cancel", async () => {
  const { start: begin, snapshot, post, paddle, emails } = await openShop();
  await begin();
  paddle.refuseWith("forbidden");
  const response = await post("/learner/pass/cancel");

  expect(response.status).toBe(502);
  expect(await response.json()).toMatchObject({ error: { code: "payment-service" } });
  expect((await snapshot()).pass?.isCancelled).toBe(false);
  expect(emails.at(-1)?.to).toBe("support@streetthai.test");
});

test("switched off, nothing is for sale, and a Pass that runs can still be cancelled", async () => {
  const { post, call } = await openShop({ isOffered: false });
  const config = await call("/checkout/config", undefined, "", "GET");
  expect(await config.json()).toMatchObject({ isMonthlyPassOffered: false });
  expect((await post("/learner/pass/checkout", agreement)).status).toBe(404);
  expect((await post("/learner/pass/cancel")).status).toBe(409);
});

test("a preview sells nothing and ends nothing", async () => {
  const { post, call } = await openShop({ hasKeeper: false });
  const config = await call("/checkout/config", undefined, "", "GET");
  expect(await config.json()).toMatchObject({ isMonthlyPassOffered: false });
  for (const path of ["checkout", "cancel", "turn-on-again", "card"]) {
    expect((await post(`/learner/pass/${path}`, agreement)).status).toBe(404);
  }
});

test("only a checkout that this server made gets the first email", async () => {
  const { paddle, emails, sendAll, snapshot, learnerId } = await openShop();
  paddle.startElsewhere({ learnerId: await learnerId() });
  await sendAll();
  expect((await snapshot()).pass?.phase).toBe("free_days");
  expect(emails).toEqual([]);

  const other = await openShop();
  await other.start();
  expect(other.emails.map(({ subject }) => subject)).toEqual([
    "Your free days have started. The first $9.99 is taken on Sunday 3 January",
  ]);
});
