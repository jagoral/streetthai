import {
  freeDaysFor,
  memoryEntitlementStore,
  MS_PER_DAY,
  parsePaddleWebhook,
  passOpenUntil,
  type StoredEntitlement,
} from "@streetthai/entitlements";
import { createWideEventLogger } from "@streetthai/logging";
import * as fc from "fast-check";
import { expect, test } from "vitest";
import { createFakePaddle, createPassKeeper } from "../index.ts";

/**
 * Random stories on the real rules, the real look and the real parser, against a pretend Paddle. They ask for
 * the promises of `specs/tla/PassMonthly.tla` after each look.
 */
const learnerId = "learner-1";
const prices = { pass90d: "pri_pass", monthly: "pri_month", annual: "pri_year" };
const start = Date.UTC(2026, 11, 27, 11, 45);
const hourMs = 60 * 60_000;

const stepArbitrary = fc.oneof(
  { weight: 3, arbitrary: fc.record({ type: fc.constant("open" as const) }) },
  {
    weight: 4,
    arbitrary: fc.record({
      type: fc.constant("finish" as const),
      which: fc.nat(3),
      isCardRefused: fc.boolean(),
    }),
  },
  { weight: 4, arbitrary: fc.record({ type: fc.constant("cancel" as const) }) },
  { weight: 2, arbitrary: fc.record({ type: fc.constant("turn_on" as const) }) },
  { weight: 1, arbitrary: fc.record({ type: fc.constant("delete" as const) }) },
  { weight: 2, arbitrary: fc.record({ type: fc.constant("pay_late" as const) }) },
  { weight: 5, arbitrary: fc.record({ type: fc.constant("deliver" as const), which: fc.nat(30) }) },
  { weight: 3, arbitrary: fc.record({ type: fc.constant("look" as const) }) },
  {
    weight: 6,
    arbitrary: fc.record({
      type: fc.constant("wait" as const),
      hours: fc.constantFrom(0.1, 1, 24, 72, 167.6, 168, 719.7, 720),
      isBetween: fc.boolean(),
    }),
  },
);

type Step = typeof stepArbitrary extends fc.Arbitrary<infer S> ? S : never;

interface TimeSpan {
  readonly from: Date;
  readonly to: Date;
}

async function live(steps: readonly Step[]) {
  let nowMs = start;
  const now = () => new Date(nowMs);
  let deletedAt: Date | null = null;
  const store = memoryEntitlementStore({ learnerExists: () => deletedAt === null });
  const paddle = createFakePaddle({ now });
  const alarms: string[] = [];
  const keeper = createPassKeeper({
    now,
    logger: createWideEventLogger({ now, write: () => {} }),
    store,
    paddle: paddle.api,
    place: "staging",
    emailSender: {
      send: async ({ subject }) => {
        if (subject.includes("alarm")) alarms.push(subject);
      },
    },
    emailFrom: "a@streetthai.test",
    alarmTo: "b@streetthai.test",
    appUrl: "https://streetthai.test",
    emailOf: async () => (deletedAt === null ? "learner@example.com" : null),
  });
  const checkouts: string[] = [];
  const wishes = new Map<string, Date>();
  const subscriptions: string[] = [];
  const freeDays: TimeSpan[] = [];
  const row = () => store.getByLearnerId(learnerId);

  async function look() {
    await keeper.look();
    check(await row());
  }

  /** What must be true whenever the server has just looked. */
  function check(held: StoredEntitlement | null) {
    const kept = paddle.payments.filter(
      ({ takenAt, isGivenBack }) => takenAt !== null && !isGivenBack,
    );
    const freeUntil = start + 7 * MS_PER_DAY;
    for (const { takenAt } of paddle.payments) {
      if (takenAt !== null) expect(takenAt.getTime()).toBeGreaterThanOrEqual(freeUntil);
    }
    for (const [i, a] of kept.entries()) {
      for (const b of kept.slice(i + 1)) {
        expect(a.periodEndsAt <= b.periodStartsAt || b.periodEndsAt <= a.periodStartsAt).toBe(true);
      }
    }
    for (const { subscriptionId, takenAt } of kept) {
      const wish = wishes.get(subscriptionId);
      if (wish !== undefined && takenAt !== null)
        expect(takenAt.getTime()).toBeLessThanOrEqual(wish.getTime());
      if (deletedAt !== null && takenAt !== null) {
        expect(takenAt.getTime()).toBeLessThanOrEqual(deletedAt.getTime());
      }
    }
    if (deletedAt !== null) return;
    const openUntil = held === null ? null : passOpenUntil(held);
    const isOpen = openUntil !== null && now() < openUntil;
    const covers = (from: Date, to: Date, moreMs: number) =>
      from <= now() && now().getTime() < to.getTime() + moreMs;
    const isPaid = kept.some((p) => covers(p.periodStartsAt, p.periodEndsAt, 0));
    if (isPaid) expect(isOpen).toBe(true);
    if (isOpen) {
      const mayBeOpen =
        kept.some((p) => covers(p.periodStartsAt, p.periodEndsAt, hourMs)) ||
        freeDays.some(({ from, to }) => covers(from, to, hourMs)) ||
        paddle.payments.some(({ takenAt }) => takenAt === null);
      expect(mayBeOpen).toBe(true);
    }
  }

  for (const step of steps) {
    nowMs += 1_000;
    switch (step.type) {
      case "open": {
        const held = await store.openRow(learnerId, "Asia/Bangkok", now());
        if (held === null || held.subscriptionActive) break;
        const agreement = {
          learnerId,
          place: "staging",
          art16mConsentedAt: now().toISOString(),
          legalTextDate: "28 Dec 2026",
          timeZone: "Asia/Bangkok",
        };
        checkouts.push(await paddle.api.createCheckout(agreement, freeDaysFor(held, now())));
        break;
      }
      case "finish": {
        const transactionId = checkouts[step.which];
        if (transactionId === undefined || transactionId === "used") break;
        checkouts[step.which] = "used";
        const id = paddle.finishCheckout(transactionId, step.isCardRefused);
        subscriptions.push(id);
        if (paddle.statusOf(id) === "trialing") {
          freeDays.push({ from: now(), to: new Date(nowMs + 7 * MS_PER_DAY) });
        }
        break;
      }
      case "cancel": {
        const held = await row();
        const at = now();
        const outcome = deletedAt === null ? await keeper.cancel(learnerId) : "not_running";
        const id = held?.paddleSubscriptionId;
        if (outcome === "done" && id && !wishes.has(id)) wishes.set(id, at);
        break;
      }
      case "turn_on": {
        const held = await row();
        const outcome = deletedAt === null ? await keeper.turnOnAgain(learnerId) : "not_running";
        const id = held?.paddleSubscriptionId;
        if (outcome === "done" && id) wishes.delete(id);
        break;
      }
      case "delete":
        if ((await row()) !== null) deletedAt ??= now();
        break;
      case "pay_late":
        for (const id of subscriptions) paddle.payLate(id);
        break;
      case "deliver": {
        const body = paddle.messages[step.which];
        if (body === undefined) break;
        const event = parsePaddleWebhook(body, prices);
        if (event.kind === "malformed") throw new Error(event.parseReason);
        await store.ingestPaddleWebhook(event, now());
        break;
      }
      case "look":
        await look();
        break;
      case "wait": {
        const until = nowMs + step.hours * hourMs;
        while (nowMs < until) {
          nowMs = Math.min(until, nowMs + 6 * hourMs);
          paddle.beginMonths();
          if (step.isBetween && nowMs === until) break;
          paddle.charge();
          await look();
        }
        break;
      }
    }
  }
  paddle.charge();
  nowMs += 2 * hourMs;
  paddle.bill();
  await look();
  await look();
  expect(alarms).toEqual([]);
}

test("in any story nobody pays too early, twice, or after a cancel, and who has paid gets in", async () => {
  await fc.assert(
    fc.asyncProperty(fc.array(stepArbitrary, { minLength: 4, maxLength: 40 }), live),
    { seed: 203, numRuns: 5_000 },
  );
});
