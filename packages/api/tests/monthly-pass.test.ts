import {
  memoryEntitlementStore,
  MS_PER_DAY,
  parsePaddleWebhook,
  type EntitlementStore,
} from "@streetthai/entitlements";
import { createWideEventLogger } from "@streetthai/logging";
import { expect, test } from "vitest";
import {
  createFakePaddle,
  createPaddleSubscriptions,
  createPassKeeper,
  type OutgoingEmail,
} from "../index.ts";

const start = Date.UTC(2026, 11, 27, 11, 45);
const hourMs = 60 * 60_000;
const prices = { pass90d: "pri_pass" };

/** `toMatchObject` in Bun 1.4.5 takes any two dates for equal, so dates are compared as text. */
const plain = (value: unknown): unknown => JSON.parse(JSON.stringify(value));

function openShop() {
  let nowMs = start;
  const now = () => new Date(nowMs);
  const deleted = new Set<string>();
  const store: EntitlementStore = memoryEntitlementStore({
    learnerExists: (learnerId) => !deleted.has(learnerId),
  });
  const paddle = createFakePaddle({ now });
  const emails: OutgoingEmail[] = [];
  let areEmailsRefused = false;
  const keeper = createPassKeeper({
    now,
    logger: createWideEventLogger({ now, write: () => {} }),
    store,
    paddle: paddle.api,
    place: "staging",
    emailSender: {
      async send(email) {
        if (areEmailsRefused) throw new RangeError("no email today");
        emails.push(email);
      },
    },
    emailFrom: "StreetThai <a@streetthai.test>",
    alarmTo: "support@streetthai.test",
    appUrl: "https://streetthai.test",
    emailOf: async (learnerId) => (deleted.has(learnerId) ? null : `${learnerId}@example.com`),
  });
  const deliver = async (bodies: readonly string[] = paddle.messages) => {
    for (const body of bodies) {
      const event = parsePaddleWebhook(body, prices);
      if (event.kind === "malformed") throw new Error(event.parseReason);
      await store.ingestPaddleWebhook(event, now());
    }
  };
  const agreementOf = (learnerId: string, place = "staging") => ({
    learnerId,
    place,
    art16mConsentedAt: now().toISOString(),
    legalTextDate: "28 Dec 2026",
    timeZone: "Asia/Bangkok",
  });
  const subscribe = async (learnerId = "sam", freeDays = 7, isCardRefused = false) => {
    await store.openRow(learnerId, "Asia/Bangkok", now());
    const checkout = await paddle.api.createCheckout(agreementOf(learnerId), freeDays);
    return paddle.finishCheckout(checkout, isCardRefused);
  };
  const goTo = (ms: number) => {
    nowMs = ms;
  };
  const alarms = () => emails.filter(({ to }) => to === "support@streetthai.test");
  const mails = () => emails.filter(({ to }) => to !== "support@streetthai.test");
  return {
    store,
    paddle,
    keeper,
    deliver,
    subscribe,
    agreementOf,
    goTo,
    deleted,
    alarms,
    mails,
    refuseEmails: (isRefused: boolean) => {
      areEmailsRefused = isRefused;
    },
    row: (learnerId = "sam") => store.getByLearnerId(learnerId),
  };
}

test("one email comes at the start and one two days before the first payment, and none twice", async () => {
  const { keeper, subscribe, goTo, mails } = openShop();
  await subscribe();
  await keeper.look();
  await keeper.look();
  goTo(start + 5 * MS_PER_DAY - hourMs);
  await keeper.look();
  expect(mails().map(({ subject }) => subject)).toEqual([
    "Your free days have started. The first $9.99 is taken on Sunday 3 January",
  ]);
  goTo(start + 5 * MS_PER_DAY + hourMs);
  await keeper.look();
  await keeper.look();
  expect(mails().map(({ subject }) => subject)).toEqual([
    "Your free days have started. The first $9.99 is taken on Sunday 3 January",
    "On Sunday 3 January, the first $9.99 is taken",
  ]);
  expect(mails()[1]?.text).toContain("Sunday 3 January at 18:45 (Bangkok time)");
});

test("a cancel in the free days sends no reminder, and nothing is taken", async () => {
  const { paddle, keeper, subscribe, goTo, mails, row } = openShop();
  await subscribe();
  await keeper.look();
  expect(await keeper.cancel("sam")).toBe("done");
  goTo(start + 6 * MS_PER_DAY);
  await keeper.look();
  goTo(start + 8 * MS_PER_DAY);
  paddle.bill();
  await keeper.look();

  expect(mails().map(({ subject }) => subject)).toEqual([
    "Your free days have started. The first $9.99 is taken on Sunday 3 January",
    "Your Thailand Pass is cancelled",
  ]);
  expect(mails()[1]?.text).toContain("You pay nothing.");
  expect(mails()[1]?.text).toContain("Everything stays open until Sunday 3 January, 18:45");
  expect(paddle.payments).toEqual([]);
  expect(plain(await row())).toMatchObject({
    paddleStatus: "canceled",
    expiresAt: new Date(start + 7 * MS_PER_DAY).toISOString(),
  });
});

test("a cancel that was written down before a crash reaches Paddle with the next look", async () => {
  const { paddle, keeper, store, subscribe, goTo } = openShop();
  await subscribe();
  await keeper.look();
  await store.changeRow(
    "sam",
    (row) => ({ ...row, cancelAskedAt: new Date(start + 1_000) }),
    new Date(start),
  );
  await keeper.look();
  goTo(start + 7 * MS_PER_DAY);
  paddle.bill();

  expect(paddle.payments).toEqual([]);
});

test("a cancel in the last 30 minutes counts: the payment goes back and the Pass ends", async () => {
  const { paddle, keeper, subscribe, goTo, row, alarms } = openShop();
  const subscriptionId = await subscribe();
  await keeper.look();
  goTo(start + 7 * MS_PER_DAY - 10 * 60_000);
  expect(await keeper.cancel("sam")).toBe("done");
  await keeper.look();
  goTo(start + 7 * MS_PER_DAY + 2 * 60_000);
  paddle.bill();
  await keeper.look();

  expect(paddle.payments.map(({ isGivenBack }) => isGivenBack)).toEqual([true]);
  expect(paddle.statusOf(subscriptionId)).toBe("canceled");
  expect((await row())?.expiresAt).toEqual(new Date(start + 7 * MS_PER_DAY));
  expect(alarms()).toEqual([]);
});

test("a cancel that Paddle refuses never looks like one, and we are told", async () => {
  const { paddle, keeper, subscribe, row, alarms, mails } = openShop();
  await subscribe();
  await keeper.look();
  paddle.refuseWith("forbidden");

  expect(await keeper.cancel("sam")).toBe("refused");
  expect((await row())?.cancelAskedAt).toBeNull();
  expect(alarms().map(({ subject }) => subject)).toEqual([
    'StreetThai alarm: Paddle did not do "cancel"',
  ]);
  expect(mails()).toHaveLength(1);
});

test("a cancelled Pass can be turned on again, and an old message does not cancel it once more", async () => {
  const { paddle, keeper, subscribe, deliver, goTo, row } = openShop();
  await subscribe();
  await keeper.look();
  goTo(start + MS_PER_DAY);
  await keeper.cancel("sam");
  goTo(start + 2 * MS_PER_DAY);
  expect(await keeper.turnOnAgain("sam")).toBe("done");
  await deliver();
  await keeper.look();
  goTo(start + 7 * MS_PER_DAY);
  paddle.bill();

  expect((await row())?.cancelAskedAt).toBeNull();
  expect(paddle.payments).toHaveLength(1);
});

test("in the last 30 minutes a cancelled Pass can not be turned on again", async () => {
  const { keeper, subscribe, goTo, row } = openShop();
  await subscribe();
  await keeper.look();
  await keeper.cancel("sam");
  goTo(start + 7 * MS_PER_DAY - 60_000);

  expect(await keeper.turnOnAgain("sam")).toBe("locked");
  expect((await row())?.cancelAskedAt).not.toBeNull();
});

test("a refused card locks the Pass, and the money opens it again", async () => {
  const { paddle, keeper, subscribe, goTo, row } = openShop();
  const subscriptionId = await subscribe("sam", 7, true);
  await keeper.look();
  goTo(start + 7 * MS_PER_DAY);
  paddle.bill();
  await keeper.look();
  expect(plain(await row())).toMatchObject({
    paddleStatus: "past_due",
    expiresAt: new Date(start + 7 * MS_PER_DAY).toISOString(),
  });
  goTo(start + 9 * MS_PER_DAY);
  paddle.payLate(subscriptionId);
  await keeper.look();

  expect(plain(await row())).toMatchObject({
    paddleStatus: "active",
    expiresAt: new Date(start + 37 * MS_PER_DAY).toISOString(),
  });
});

test("a cancel after a refused card ends it at once, and nothing is taken later", async () => {
  const { paddle, keeper, subscribe, goTo, mails } = openShop();
  const subscriptionId = await subscribe("sam", 7, true);
  await keeper.look();
  goTo(start + 7 * MS_PER_DAY);
  paddle.bill();
  await keeper.look();
  expect(await keeper.cancel("sam")).toBe("done");
  expect(await keeper.cancel("sam")).toBe("not_running");
  expect(mails().at(-1)?.text).toContain("You owe nothing.");
  expect(mails()).toHaveLength(2);
  paddle.payLate(subscriptionId);

  expect(paddle.statusOf(subscriptionId)).toBe("canceled");
  expect(paddle.payments).toEqual([]);
});

test("a cancel after a refused card, whose message never came, opens no free month", async () => {
  const { paddle, keeper, subscribe, deliver, goTo, row } = openShop();
  await subscribe("sam", 7, true);
  await keeper.look();
  goTo(start + 7 * MS_PER_DAY);
  paddle.beginMonths();
  await deliver();
  paddle.charge();
  expect(await keeper.cancel("sam")).toBe("done");
  await keeper.look();

  expect((await row())?.expiresAt).toEqual(new Date(start + 7 * MS_PER_DAY));
});

test("of two checkouts in two tabs the first one counts, and the second takes nothing", async () => {
  const { paddle, keeper, store, agreementOf, row } = openShop();
  await store.openRow("sam", "Asia/Bangkok", new Date(start));
  const one = await paddle.api.createCheckout(agreementOf("sam"), 7);
  const two = await paddle.api.createCheckout(agreementOf("sam"), 0);
  const first = paddle.finishCheckout(one);
  await keeper.look();
  const second = paddle.finishCheckout(two);
  await keeper.look();

  expect((await row())?.paddleSubscriptionId).toBe(first);
  expect(paddle.statusOf(first)).toBe("trialing");
  expect(paddle.statusOf(second)).toBe("canceled");
  expect(paddle.payments.map(({ isGivenBack }) => isGivenBack)).toEqual([true]);
});

test("a message about a second subscription does not push out the one that runs", async () => {
  const { subscribe, deliver, row, paddle } = openShop();
  const first = await subscribe();
  await deliver();
  await subscribe("sam", 0);
  await deliver(paddle.messages.slice(-1));

  expect((await row())?.paddleSubscriptionId).toBe(first);
});

test("an account that is deleted while Paddle charges the card gets its money back", async () => {
  const { paddle, keeper, subscribe, deliver, goTo, deleted } = openShop();
  const subscriptionId = await subscribe();
  await keeper.look();
  goTo(start + 7 * MS_PER_DAY);
  paddle.beginMonths();
  await deliver();
  deleted.add("sam");
  goTo(start + 7 * MS_PER_DAY + 2_000);
  paddle.charge();
  goTo(start + 7 * MS_PER_DAY + 50 * 60_000);
  await keeper.look();

  expect(paddle.payments.map(({ isGivenBack }) => isGivenBack)).toEqual([true]);
  expect(paddle.statusOf(subscriptionId)).toBe("canceled");
});

test("a subscription of an account that we never knew is reported by name and not ended", async () => {
  const { paddle, keeper, agreementOf, alarms } = openShop();
  const subscriptionId = paddle.startElsewhere(agreementOf("nobody"));
  await keeper.look();

  expect(paddle.statusOf(subscriptionId)).toBe("trialing");
  expect(alarms()[0]?.text).toContain(subscriptionId);
});

test("an alarm about the same case comes once a day, although each look finds it again", async () => {
  const { paddle, keeper, agreementOf, alarms, goTo } = openShop();
  const first = paddle.startElsewhere(agreementOf("nobody"));
  for (let hour = 0; hour < 24; hour += 1) {
    goTo(start + hour * hourMs);
    await keeper.look();
  }
  expect(alarms()).toHaveLength(1);

  const second = paddle.startElsewhere(agreementOf("nobody-else"));
  await keeper.look();
  expect(alarms()).toHaveLength(2);
  expect(alarms()[1]?.text).toContain(second);

  goTo(start + 24 * hourMs);
  await keeper.look();
  expect(alarms()).toHaveLength(3);
  expect(alarms()[2]?.text).toContain(first);
});

test("an alarm that could not be sent is tried again with the next look", async () => {
  const { paddle, keeper, agreementOf, alarms, refuseEmails } = openShop();
  paddle.startElsewhere(agreementOf("nobody"));
  refuseEmails(true);
  await keeper.look();
  expect(alarms()).toEqual([]);
  refuseEmails(false);
  await keeper.look();
  expect(alarms()).toHaveLength(1);
});

test("a subscription that was not made in our checkout gets no email with our price", async () => {
  const { paddle, keeper, deliver, store, goTo, mails, row } = openShop();
  await store.openRow("sam", "Asia/Bangkok", new Date(start));
  paddle.startElsewhere({ learnerId: "sam" });
  await deliver();
  await keeper.look();
  goTo(start + 6 * MS_PER_DAY);
  await keeper.look();

  expect((await row())?.paddleStatus).toBe("trialing");
  expect(mails()).toEqual([]);
});

test("a subscription of another place is left alone, also when its account is deleted here", async () => {
  const { paddle, keeper, store, agreementOf, deleted, alarms } = openShop();
  await store.openRow("sam", "Asia/Bangkok", new Date(start));
  deleted.add("sam");
  const elsewhere = paddle.startElsewhere(agreementOf("sam", "production"));
  const unmarked = paddle.startElsewhere({});
  await keeper.look();

  expect(paddle.statusOf(elsewhere)).toBe("trialing");
  expect(paddle.statusOf(unmarked)).toBe("trialing");
  expect(alarms()).toEqual([]);
});

test("four deleted accounts at once end nothing, because that looks like the wrong database", async () => {
  const { paddle, keeper, subscribe, deleted, alarms } = openShop();
  const learners = ["ann", "ben", "cat", "dan"];
  const subscriptionIds: string[] = [];
  for (const learnerId of learners) subscriptionIds.push(await subscribe(learnerId));
  await keeper.look();
  for (const learnerId of learners) deleted.add(learnerId);
  await keeper.look();

  expect(subscriptionIds.map((id) => paddle.statusOf(id))).toEqual(Array(4).fill("trialing"));
  await keeper.look();
  expect(alarms()).toHaveLength(1);
  deleted.delete("dan");
  await keeper.look();
  expect(subscriptionIds.map((id) => paddle.statusOf(id))).toEqual([
    "canceled",
    "canceled",
    "canceled",
    "trialing",
  ]);
});

test("a database that can not be read ends nothing, and is asked again after five minutes", async () => {
  const { paddle, store, subscribe, keeper } = openShop();
  const subscriptionId = await subscribe();
  await keeper.look();
  store.lookAt = async () => {
    throw new RangeError("the database is away");
  };
  const next = await keeper.look();

  expect(next).toEqual(new Date(start + 5 * 60_000));
  expect(paddle.statusOf(subscriptionId)).toBe("trialing");
});

test("each checkout has one price, and only the free days differ", async () => {
  const bodies: unknown[] = [];
  const paddle = createPaddleSubscriptions({
    environment: "sandbox",
    apiKey: "pdl_sdbx_test",
    productPriceId: "pri_pass",
    fetch: async (input, init) => {
      if (init.method === "POST") bodies.push(JSON.parse(String(init.body)));
      return Response.json({ data: { id: "txn_1", product_id: "pro_1" }, url: input });
    },
  });
  const agreement = openShop().agreementOf("sam");
  await paddle.createCheckout(agreement, 7);
  await paddle.createCheckout(agreement, 0);
  const price = {
    product_id: "pro_1",
    name: "Thailand Pass",
    description: "Thailand Pass, monthly",
    unit_price: { amount: "999", currency_code: "USD" },
    billing_cycle: { interval: "month", frequency: 1 },
    tax_mode: "internal",
    quantity: { minimum: 1, maximum: 1 },
  };

  expect(bodies).toEqual([
    {
      items: [
        {
          quantity: 1,
          price: {
            ...price,
            trial_period: { interval: "day", frequency: 7, requires_payment_method: true },
          },
        },
      ],
      custom_data: agreement,
    },
    { items: [{ quantity: 1, price }], custom_data: agreement },
  ]);
});
