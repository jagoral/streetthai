import { describe, expect, test } from "vitest";
import {
  canExtendThailandPass,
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

describe("Extending a Thailand Pass", () => {
  test.each([
    { daysLeft: 1, sold: true },
    { daysLeft: 274, sold: true },
    { daysLeft: 275, sold: true },
    { daysLeft: 275.001, sold: false },
    { daysLeft: 276, sold: false },
    { daysLeft: 365, sold: false },
  ])("with $daysLeft days left it is sold: $sold", ({ daysLeft, sold }) => {
    expect(canExtendThailandPass(day(daysLeft), day(0))).toBe(sold);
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
    });
    expect(evaluateOfflineEntitlement(reconciled, day(50)).hasPaidAccess).toBe(false);
  });
});
