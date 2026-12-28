import { describe, expect, test } from "vitest";
import {
  evaluateOfflineEntitlement,
  INITIAL_ENTITLEMENT_STATE,
  MS_PER_DAY,
  reconcileOfflineEntitlement,
  reduceEntitlement,
  resolveEffectiveEntitlement,
} from "../index.ts";

const day = (n: number) => new Date(Date.UTC(2026, 0, 1) + n * MS_PER_DAY);

describe("Thailand Pass activation and stacking", () => {
  test("first Thailand Pass grants 90 days from now", () => {
    const result = reduceEntitlement(
      INITIAL_ENTITLEMENT_STATE,
      { type: "thailand_pass.activated" },
      day(0),
    );

    expect(result).toEqual({
      status: "thailand_pass",
      expiresAt: day(90),
      subscriptionActive: false,
    });
  });

  test("stacking Thailand Passes adds +90d and caps banked time at 365 days from now", () => {
    let current = INITIAL_ENTITLEMENT_STATE;
    const expectedDays = [90, 180, 270, 360, 365, 365];

    for (const expectedDay of expectedDays) {
      const next = reduceEntitlement(current, { type: "thailand_pass.activated" }, day(0));
      expect(next.status).toBe("thailand_pass");
      expect(next.expiresAt).toEqual(day(expectedDay));
      current = next;
    }
  });

  test("activating a Thailand Pass after expiry starts fresh from now", () => {
    const first = reduceEntitlement(
      INITIAL_ENTITLEMENT_STATE,
      { type: "thailand_pass.activated" },
      day(0),
    );
    const second = reduceEntitlement(first, { type: "thailand_pass.activated" }, day(100));

    expect(second).toEqual({
      status: "thailand_pass",
      expiresAt: day(190),
      subscriptionActive: false,
    });
  });
});

describe("Thailand Pass refund", () => {
  test("refunding one of two stacked passes subtracts 90 days and preserves remaining days", () => {
    const p1 = reduceEntitlement(
      INITIAL_ENTITLEMENT_STATE,
      { type: "thailand_pass.activated" },
      day(0),
    );
    const p2 = reduceEntitlement(p1, { type: "thailand_pass.activated" }, day(0));

    const refunded = reduceEntitlement(p2, { type: "thailand_pass.refunded" }, day(10));

    expect(refunded).toEqual({
      status: "thailand_pass",
      expiresAt: day(90),
      subscriptionActive: false,
    });
  });

  test("refunding when remaining time is <= 90 days clamps to now and transitions to free", () => {
    const p1 = reduceEntitlement(
      INITIAL_ENTITLEMENT_STATE,
      { type: "thailand_pass.activated" },
      day(0),
    );

    const refunded = reduceEntitlement(p1, { type: "thailand_pass.refunded" }, day(10));

    expect(refunded).toEqual({
      status: "free",
      expiresAt: null,
      subscriptionActive: false,
    });
  });
});

describe("Effective Entitlement", () => {
  test("effective entitlement expires to free at expiresAt", () => {
    const pass = reduceEntitlement(
      INITIAL_ENTITLEMENT_STATE,
      { type: "thailand_pass.activated" },
      day(0),
    );

    expect(resolveEffectiveEntitlement(pass, day(89))).toEqual({
      status: "thailand_pass",
      expiresAt: day(90),
      hasPaidAccess: true,
      passEndedAt: null,
    });
    expect(resolveEffectiveEntitlement(pass, day(90))).toEqual({
      status: "free",
      expiresAt: null,
      hasPaidAccess: false,
      passEndedAt: day(90),
    });
  });
});

describe("When the last Thailand Pass ended", () => {
  const pass = reduceEntitlement(
    INITIAL_ENTITLEMENT_STATE,
    { type: "thailand_pass.activated" },
    day(0),
  );

  test("the end date stays known until a new Thailand Pass starts", () => {
    expect(resolveEffectiveEntitlement(pass, day(400)).passEndedAt).toEqual(day(90));

    const next = reduceEntitlement(pass, { type: "thailand_pass.activated" }, day(400));
    expect(resolveEffectiveEntitlement(next, day(400)).passEndedAt).toBeNull();
    expect(resolveEffectiveEntitlement(next, day(490)).passEndedAt).toEqual(day(490));
  });

  test("a Learner who never had a Thailand Pass, or got a full refund, has no end date", () => {
    const refund = { type: "thailand_pass.refunded" } as const;
    const whileActive = reduceEntitlement(pass, refund, day(10));
    const afterTheEnd = reduceEntitlement(pass, refund, day(95));

    for (const state of [INITIAL_ENTITLEMENT_STATE, whileActive, afterTheEnd]) {
      expect(resolveEffectiveEntitlement(state, day(100)).passEndedAt).toBeNull();
    }
  });

  test("the monthly Pass keeps its end date too", () => {
    const subscription = {
      status: "subscription",
      expiresAt: day(30),
      subscriptionActive: false,
    } as const;

    expect(resolveEffectiveEntitlement(subscription, day(31)).passEndedAt).toEqual(day(30));
  });

  test("a phone keeps the date from the server, and works it out itself while offline", () => {
    const told = reconcileOfflineEntitlement(
      null,
      { status: "free", expiresAt: null, passEndedAt: day(90), checkedAt: day(91) },
      day(91),
    );
    expect(evaluateOfflineEntitlement(told, day(120)).passEndedAt).toEqual(day(90));

    const offline = reconcileOfflineEntitlement(
      null,
      { status: "thailand_pass", expiresAt: day(90), passEndedAt: null, checkedAt: day(0) },
      day(0),
    );
    expect(evaluateOfflineEntitlement(offline, day(89)).passEndedAt).toBeNull();
    expect(evaluateOfflineEntitlement(offline, day(96)).passEndedAt).toBeNull();
    expect(evaluateOfflineEntitlement(offline, day(97)).passEndedAt).toEqual(day(90));
  });
});

describe("Offline Allowance and monotonic highWaterAt", () => {
  test("retains paid access up to expiresAt + 7 days offline and cuts off at +7d", () => {
    const cache = reconcileOfflineEntitlement(
      null,
      { status: "thailand_pass", expiresAt: day(90), passEndedAt: null, checkedAt: day(0) },
      day(0),
    );

    const beforeExpiry = evaluateOfflineEntitlement(cache, day(89));
    expect(beforeExpiry.hasPaidAccess).toBe(true);
    expect(beforeExpiry.inOfflineAllowance).toBe(false);

    const inAllowance = evaluateOfflineEntitlement(cache, day(96));
    expect(inAllowance.hasPaidAccess).toBe(true);
    expect(inAllowance.inOfflineAllowance).toBe(true);
    expect(inAllowance.status).toBe("thailand_pass");
    expect(inAllowance.highWaterAt).toEqual(day(96));

    const atCutoff = evaluateOfflineEntitlement(cache, day(97));
    expect(atCutoff.hasPaidAccess).toBe(false);
    expect(atCutoff.inOfflineAllowance).toBe(false);
    expect(atCutoff.status).toBe("free");
    expect(atCutoff.highWaterAt).toEqual(day(97));
  });

  test("rolling the device clock backward cannot revive expired offline access or decrease highWaterAt", () => {
    const initial = reconcileOfflineEntitlement(
      null,
      { status: "subscription", expiresAt: day(30), passEndedAt: null, checkedAt: day(0) },
      day(0),
    );
    const pastCutoff = evaluateOfflineEntitlement(initial, day(37));
    expect(pastCutoff.hasPaidAccess).toBe(false);

    const rolledBack = evaluateOfflineEntitlement(
      { ...initial, highWaterAt: pastCutoff.highWaterAt },
      day(10),
    );

    expect(rolledBack.hasPaidAccess).toBe(false);
    expect(rolledBack.status).toBe("free");
    expect(rolledBack.highWaterAt).toEqual(day(37));
  });

  test("reconnecting replaces cached status with server truth while preserving monotonic highWaterAt", () => {
    const reconciled = reconcileOfflineEntitlement(
      day(95),
      { status: "free", expiresAt: null, passEndedAt: null, checkedAt: day(91) },
      day(50),
    );

    expect(reconciled).toEqual({
      status: "free",
      expiresAt: null,
      passEndedAt: null,
      checkedAt: day(91),
      highWaterAt: day(95),
      pass: null,
      freeDays: null,
      offlineAllowanceDays: 7,
    });
    expect(evaluateOfflineEntitlement(reconciled, day(50)).hasPaidAccess).toBe(false);
  });
});

describe("the monthly Thailand Pass without a signal", () => {
  test("the free days have no Offline Allowance, so a phone that stays offline gets no longer trial", () => {
    const cache = cacheOf("free_days", 0);
    expect(evaluateOfflineEntitlement(cache, day(6.99)).hasPaidAccess).toBe(true);
    expect(evaluateOfflineEntitlement(cache, day(7)).hasPaidAccess).toBe(false);
  });

  test("a paid month stays open for 7 days more, and keeps what the pages say about it", () => {
    const evaluation = evaluateOfflineEntitlement(cacheOf("paid", 7), day(13));
    expect(evaluation.inOfflineAllowance).toBe(true);
    expect(evaluation.pass?.phase).toBe("paid");
    expect(evaluation.freeDays).toBe(0);
    expect(evaluateOfflineEntitlement(cacheOf("paid", 7), day(14)).hasPaidAccess).toBe(false);
  });

  test("only a cancelled Pass is known to have ended when no server has said so", () => {
    expect(evaluateOfflineEntitlement(cacheOf("paid", 7), day(20)).passEndedAt).toBeNull();
    expect(evaluateOfflineEntitlement(cacheOf("paid", 7, true), day(20)).passEndedAt).toEqual(
      day(7),
    );
  });
});

function cacheOf(phase: "free_days" | "paid", offlineAllowanceDays: number, isCancelled = false) {
  return reconcileOfflineEntitlement(
    null,
    {
      status: "subscription",
      expiresAt: day(7),
      passEndedAt: null,
      checkedAt: day(0),
      pass: { phase, endsAt: day(7), isCancelled },
      freeDays: 0,
      offlineAllowanceDays,
    },
    day(0),
  );
}
