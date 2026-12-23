import { createTestApi, type OutgoingEmail } from "@streetthai/api";
import { createDb } from "@streetthai/db";
import {
  entitlementSnapshotSchema,
  MS_PER_DAY,
  signPaddleWebhook,
  type CheckoutConfig,
  type EntitlementSnapshot,
} from "@streetthai/entitlements";
import { getRxStorageMemory } from "rxdb/plugins/storage-memory";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import {
  BillingApiError,
  createHttpBillingApiClient,
  type BillingApiClient,
} from "../src/billing/api-client.ts";
import type { Clock } from "../src/billing/clock.ts";
import {
  pollEntitlementActivation,
  refreshEntitlementFromServer,
} from "../src/billing/entitlement-sync.ts";
import { toBillingErrorCopy } from "../src/billing/error-copy.ts";
import {
  createBrowserPaddleAdapter,
  PaddleLoadError,
  type PaddleCheckoutEvent,
  type PaddleGlobal,
  type PaddleRawEvent,
} from "../src/billing/paddle-adapter.ts";
import { createSessionStore } from "../src/billing/session-store.ts";
import { FakeBillingServer, learner } from "./billing-harness.ts";

interface FakeClock extends Clock {
  advance(ms: number): void;
}

function createFakeClock(initialIso: string): FakeClock {
  let currentMs = new Date(initialIso).getTime();
  return {
    now: () => new Date(currentMs),
    sleep: async (ms) => {
      currentMs += ms;
    },
    advance(ms) {
      currentMs += ms;
    },
  };
}

describe("createHttpBillingApiClient", () => {
  test("signs in with email OTP, reads checkout config, and loads entitlement from the real API", async () => {
    const sent: OutgoingEmail[] = [];
    const now = new Date("2026-01-01T00:00:00.000Z");
    const webhookSecret = "pdl_ntfset_test_secret";
    const api = createTestApi({
      now: () => now,
      auth: {
        emailSender: {
          send: async (email) => {
            sent.push(email);
          },
        },
      },
      paddle: { webhookSecret },
    });

    const session = createSessionStore();
    const client = createHttpBillingApiClient({
      fetch: (input, init) => api.handle(new Request(`http://localhost${input}`, init)),
      session,
    });

    const config = await client.getCheckoutConfig();
    expect(config).toEqual({
      environment: "sandbox",
      clientToken: "test_client_token",
      prices: { pass90d: "pri_pass_90d", monthly: "pri_monthly", annual: "pri_annual" },
    });

    await client.sendEmailOtp("maya@example.com");
    const otp = sent[0]?.text.match(/\b(\d{6})\b/)?.[1] ?? "";
    expect(otp).toMatch(/^\d{6}$/);

    const verified = await client.verifyEmailOtp("maya@example.com", otp);
    expect(verified.email).toBe("maya@example.com");
    expect(verified.learnerId).not.toBe("");
    expect(session.read()).toEqual(verified);

    const beforePurchase = await client.getLearnerEntitlement();
    expect(beforePurchase.status).toBe("free");

    const rawBody = JSON.stringify({
      event_id: "evt_pass_1",
      event_type: "transaction.completed",
      occurred_at: now.toISOString(),
      data: {
        id: "txn_pass_1",
        customer_id: "ctm_1",
        custom_data: {
          learnerId: verified.learnerId,
          art16mConsentedAt: now.toISOString(),
          legalTextDate: "6 Dec 2026",
        },
        items: [{ price: { id: config.prices.pass90d } }],
      },
    });
    const signature = signPaddleWebhook({
      rawBody,
      secret: webhookSecret,
      timestampSeconds: Math.floor(now.getTime() / 1000),
    });
    const webhookRes = await api.handle(
      new Request("http://localhost/api/v1/webhooks/paddle", {
        method: "POST",
        headers: { "paddle-signature": signature },
        body: rawBody,
      }),
    );
    expect(webhookRes.status).toBe(200);

    const afterPurchase = await client.getLearnerEntitlement();
    expect(afterPurchase.status).toBe("thailand_pass");
    expect(afterPurchase.expiresAt).toBe(new Date(now.getTime() + 90 * MS_PER_DAY).toISOString());
  });
});

describe("createBrowserPaddleAdapter", () => {
  test("initializes sandbox environment, forwards customData, and maps checkout events", async () => {
    let envSet: string | null = null;
    let initToken: string | null = null;
    let openedPayload: unknown = null;
    let closed = 0;
    const learnerLeaves = new AbortController();
    let triggerEvent: ((event: PaddleRawEvent) => void) | undefined;

    const fakeGlobal: PaddleGlobal = {
      Environment: {
        set: (env) => {
          envSet = env;
        },
      },
      Initialize: ({ token, eventCallback }) => {
        initToken = token;
        triggerEvent = eventCallback;
      },
      Checkout: {
        open: (options) => {
          openedPayload = options;
        },
        close: () => {
          closed += 1;
        },
      },
    };

    const adapter = createBrowserPaddleAdapter({ loadGlobal: async () => fakeGlobal });
    const config: CheckoutConfig = {
      environment: "sandbox",
      clientToken: "test_client_token",
      prices: { pass90d: "pri_pass_90d", monthly: "pri_monthly", annual: "pri_annual" },
    };
    const events: PaddleCheckoutEvent[] = [];

    await adapter.openCheckout({
      config,
      priceId: "pri_pass_90d",
      customerEmail: "maya@example.com",
      customData: {
        learnerId: "learner-1",
        art16mConsentedAt: "2026-01-01T00:00:00.000Z",
        legalTextDate: "6 Dec 2026",
      },
      onEvent: (event) => events.push(event),
      signal: learnerLeaves.signal,
    });

    expect(envSet).toBe("sandbox");
    expect(initToken).toBe("test_client_token");
    expect(openedPayload).toEqual({
      items: [{ priceId: "pri_pass_90d", quantity: 1 }],
      customer: { email: "maya@example.com" },
      customData: {
        learnerId: "learner-1",
        art16mConsentedAt: "2026-01-01T00:00:00.000Z",
        legalTextDate: "6 Dec 2026",
      },
    });

    triggerEvent?.({ name: "checkout.loaded" });
    triggerEvent?.({ name: "checkout.completed", data: { transaction_id: "txn_123" } });
    triggerEvent?.({ name: "checkout.closed" });
    triggerEvent?.({ name: "checkout.payment.failed" });
    triggerEvent?.({ name: "checkout.error" });

    expect(events).toEqual([
      { type: "checkout.loaded" },
      { type: "checkout.completed", transactionId: "txn_123" },
      { type: "checkout.closed" },
      { type: "checkout.payment_failed" },
      { type: "checkout.error" },
    ]);

    expect(closed).toBe(0);
    learnerLeaves.abort();
    expect(closed).toBe(1);
  });

  test("stays closed when the Learner leaves while Paddle.js loads", async () => {
    const loading = Promise.withResolvers<PaddleGlobal>();
    const calls: string[] = [];
    const learnerLeaves = new AbortController();
    const adapter = createBrowserPaddleAdapter({ loadGlobal: () => loading.promise });
    const opening = adapter.openCheckout({
      config: {
        environment: "sandbox",
        clientToken: "test_client_token",
        prices: { pass90d: "pri_pass_90d", monthly: "pri_monthly", annual: "pri_annual" },
      },
      priceId: "pri_pass_90d",
      customerEmail: "maya@example.com",
      customData: {
        learnerId: "learner-1",
        art16mConsentedAt: "2026-01-01T00:00:00.000Z",
        legalTextDate: "6 Dec 2026",
      },
      onEvent: ({ type }) => calls.push(type),
      signal: learnerLeaves.signal,
    });

    learnerLeaves.abort();
    loading.resolve({
      Initialize: () => calls.push("initialize"),
      Checkout: { open: () => calls.push("open"), close: () => calls.push("close") },
    });
    await opening;

    expect(calls).toEqual([]);
  });
});

describe("toBillingErrorCopy", () => {
  test("maps API error codes and load failures to static copy without echoing raw error messages", () => {
    const rawSecret = "raw internal stack detail";

    expect(toBillingErrorCopy(new BillingApiError("offline", 0, rawSecret), "checkout")).toBe(
      "You appear to be offline. Check your connection and try again.",
    );
    expect(toBillingErrorCopy(new BillingApiError("network", 0, rawSecret), "send-code")).toBe(
      "You appear to be offline. Check your connection and try again.",
    );
    expect(
      toBillingErrorCopy(new BillingApiError("rate-limited", 429, rawSecret), "send-code"),
    ).toBe("Too many attempts. Wait a minute and try again.");
    expect(
      toBillingErrorCopy(new BillingApiError("service-unavailable", 503, rawSecret), "checkout"),
    ).toBe("StreetThai is temporarily unavailable. Try again in a moment.");
    expect(
      toBillingErrorCopy(new BillingApiError("unauthorized", 401, rawSecret), "verify-code"),
    ).toBe("That code isn't right or expired. Check the newest email.");
    expect(
      toBillingErrorCopy(new BillingApiError("unauthorized", 401, rawSecret), "checkout"),
    ).toBe("Your session expired. Sign in again to continue.");
    expect(
      toBillingErrorCopy(new BillingApiError("bad-request", 400, rawSecret), "verify-code"),
    ).toBe("That code isn't right. Check the newest email.");
    expect(toBillingErrorCopy(new BillingApiError("validation", 422, rawSecret), "send-code")).toBe(
      "Enter a valid email address.",
    );
    expect(toBillingErrorCopy(new BillingApiError("internal", 500, rawSecret), "checkout")).toBe(
      "Something went wrong on our side. Try again in a moment.",
    );
    expect(toBillingErrorCopy(new PaddleLoadError(rawSecret), "checkout")).toBe(
      "Could not open checkout. Check your connection and try again.",
    );
    expect(toBillingErrorCopy(new Error(rawSecret), "resend-code")).toBe(
      "Could not resend the code. Try again.",
    );
  });
});

describe("pollEntitlementActivation", () => {
  test("reconciles into RxDB as soon as server truth activates the pass", async () => {
    const db = await createDb({
      storage: getRxStorageMemory(),
      name: "streetthai-poll-activate-test",
    });
    try {
      await db.entitlement.preload();
      const clock = createFakeClock("2026-01-01T00:00:00.000Z");
      let attempt = 0;

      const result = await pollEntitlementActivation({
        clock,
        target: { expectedStatus: "thailand_pass", previousExpiresAt: null },
        db,
        billingApi: signedInApi(async () => {
          attempt += 1;
          if (attempt < 3) {
            return {
              status: "free",
              expiresAt: null,
              passEndedAt: null,
              checkedAt: clock.now().toISOString(),
              subscriptionActive: false,
              offlineAllowanceDays: 7,
            };
          }
          return {
            status: "thailand_pass",
            expiresAt: "2026-04-01T00:00:00.000Z",
            passEndedAt: null,
            checkedAt: clock.now().toISOString(),
            subscriptionActive: false,
            offlineAllowanceDays: 7,
          };
        }),
      });

      expect(result.kind).toBe("activated");
      expect(attempt).toBe(3);
      expect(db.readOfflineEntitlement(clock.now())).toMatchObject({
        status: "thailand_pass",
        hasPaidAccess: true,
      });
    } finally {
      await db.close();
    }
  });

  test("times out cleanly after ~15s when webhook has not arrived yet", async () => {
    const db = await createDb({
      storage: getRxStorageMemory(),
      name: "streetthai-poll-timeout-test",
    });
    try {
      await db.entitlement.preload();
      const clock = createFakeClock("2026-01-01T00:00:00.000Z");

      const result = await pollEntitlementActivation({
        clock,
        target: { expectedStatus: "thailand_pass", previousExpiresAt: null },
        db,
        billingApi: signedInApi(async () => ({
          status: "free",
          expiresAt: null,
          passEndedAt: null,
          checkedAt: clock.now().toISOString(),
          subscriptionActive: false,
          offlineAllowanceDays: 7,
        })),
      });

      expect(result).toEqual({ kind: "timed_out" });
      expect(clock.now().getTime() - new Date("2026-01-01T00:00:00.000Z").getTime()).toBe(15_000);
    } finally {
      await db.close();
    }
  });

  test("reports ZodError schema drift while keeping offline errors silent", async () => {
    const db = await createDb({
      storage: getRxStorageMemory(),
      name: "streetthai-poll-schema-drift-test",
    });
    try {
      await db.entitlement.preload();
      const clock = createFakeClock("2026-01-01T00:00:00.000Z");
      const reported: z.ZodError[] = [];
      let attempt = 0;

      const result = await pollEntitlementActivation({
        clock,
        target: { expectedStatus: "thailand_pass", previousExpiresAt: null },
        db,
        onSchemaError: (error) => reported.push(error),
        billingApi: signedInApi(async () => {
          attempt += 1;
          if (attempt === 1) {
            throw new BillingApiError("offline", 0, "offline");
          }
          if (attempt === 2) {
            return entitlementSnapshotSchema.parse({ status: "unexpected_tier" });
          }
          return {
            status: "thailand_pass",
            expiresAt: "2026-04-01T00:00:00.000Z",
            passEndedAt: null,
            checkedAt: clock.now().toISOString(),
            subscriptionActive: false,
            offlineAllowanceDays: 7,
          };
        }),
      });

      expect(result.kind).toBe("activated");
      expect(attempt).toBe(3);
      expect(reported).toHaveLength(1);
      expect(reported[0]).toBeInstanceOf(z.ZodError);
    } finally {
      await db.close();
    }
  });
});

describe("refreshEntitlementFromServer", () => {
  test("drops an answer that arrives after the Learner signed out", async () => {
    const db = await createDb({ storage: getRxStorageMemory(), name: "streetthai-late-sign-out" });
    try {
      await db.entitlement.preload();
      const clock = createFakeClock("2026-01-01T00:00:00.000Z");
      const late = Promise.withResolvers<EntitlementSnapshot>();
      const api = signedInApi(() => late.promise);

      const refreshing = refreshEntitlementFromServer(api, db, clock);
      api.session.write(null);
      await db.clearEntitlement(clock.now());
      late.resolve(passAnswer);

      expect(await refreshing).toMatchObject({ refreshed: false });
      expect(db.readOfflineEntitlement(clock.now()).hasPaidAccess).toBe(false);
    } finally {
      await db.close();
    }
  });

  test("a slow answer from before a purchase does not undo it", async () => {
    const db = await createDb({ storage: getRxStorageMemory(), name: "streetthai-late-purchase" });
    try {
      await db.entitlement.preload();
      const clock = createFakeClock("2026-01-01T00:00:00.000Z");
      const slow = Promise.withResolvers<EntitlementSnapshot>();
      let asked = 0;
      const api = signedInApi(() => {
        asked += 1;
        return asked === 1 ? slow.promise : Promise.resolve(passAnswer);
      });

      const slowRefresh = refreshEntitlementFromServer(api, db, clock);
      await refreshEntitlementFromServer(api, db, clock);
      slow.resolve({ ...passAnswer, status: "free", expiresAt: null });

      expect(await slowRefresh).toMatchObject({ refreshed: true, snapshot: passAnswer });
      expect(db.readOfflineEntitlement(clock.now()).hasPaidAccess).toBe(true);
    } finally {
      await db.close();
    }
  });

  test("reports ZodError on malformed responses while preserving cached entitlement and keeping offline errors silent", async () => {
    const db = await createDb({
      storage: getRxStorageMemory(),
      name: "streetthai-refresh-schema-drift-test",
    });
    try {
      await db.entitlement.preload();
      const clock = createFakeClock("2026-01-10T00:00:00.000Z");
      await db.reconcileEntitlement(
        {
          status: "thailand_pass",
          expiresAt: new Date("2026-04-01T00:00:00.000Z"),
          passEndedAt: null,
          checkedAt: clock.now(),
        },
        clock.now(),
      );

      const session = createSessionStore();
      session.write({ learnerId: "learner-1", email: "maya@example.com", token: "tok_1" });

      const reported: z.ZodError[] = [];
      let mode: "malformed" | "offline" = "malformed";
      const billingApi = createHttpBillingApiClient({
        session,
        fetch: async () => {
          if (mode === "offline") {
            throw new TypeError("Failed to fetch");
          }
          return new Response(JSON.stringify({ status: "unknown_status" }), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        },
      });

      const driftResult = await refreshEntitlementFromServer(billingApi, db, clock, {
        onSchemaError: (error) => reported.push(error),
      });
      expect(driftResult).toEqual({ refreshed: false, error: expect.any(z.ZodError) });
      expect(reported).toHaveLength(1);
      expect(reported[0]).toBeInstanceOf(z.ZodError);
      expect(db.readOfflineEntitlement(clock.now()).status).toBe("thailand_pass");

      mode = "offline";
      const offlineResult = await refreshEntitlementFromServer(billingApi, db, clock, {
        onSchemaError: (error) => reported.push(error),
      });
      expect(offlineResult).toEqual({ refreshed: false, error: expect.any(BillingApiError) });
      expect(reported).toHaveLength(1);
    } finally {
      await db.close();
    }
  });
});

const passAnswer: EntitlementSnapshot = {
  status: "thailand_pass",
  expiresAt: "2026-04-01T00:00:00.000Z",
  passEndedAt: null,
  checkedAt: "2026-01-01T00:00:00.000Z",
  subscriptionActive: false,
  offlineAllowanceDays: 7,
};

function signedInApi(answer: () => Promise<EntitlementSnapshot>): BillingApiClient {
  const server = new FakeBillingServer(learner);
  server.answer = answer;
  return server.api;
}
