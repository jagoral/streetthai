import {
  evaluateOfflineEntitlement,
  reconcileOfflineEntitlement,
  type EntitlementSnapshotInput,
} from "@streetthai/entitlements/client";
import { expect, test } from "vitest";
import { daysAfter, lastTryDay, localDay, monthAfter } from "../src/billing/pass-dates.ts";
import { hasPass, passState } from "../src/billing/pass-state.ts";

const day0 = new Date("2026-12-27T11:45:00.000Z");
const endsAt = daysAfter(day0, 7);
const anHour = 1 / 24;

type Pass = NonNullable<EntitlementSnapshotInput["pass"]>;

/** What the page says `days` after the server's last answer. */
function stateAfter(days: number, input: Partial<EntitlementSnapshotInput>) {
  const cache = reconcileOfflineEntitlement(
    null,
    { status: "free", expiresAt: null, passEndedAt: null, checkedAt: day0, ...input },
    day0,
  );
  const now = daysAfter(day0, days);
  return passState(evaluateOfflineEntitlement(cache, now), now);
}

function monthly(phase: Pass["phase"], isCancelled = false): Partial<EntitlementSnapshotInput> {
  return {
    status: "subscription",
    expiresAt: isCancelled ? endsAt : daysAfter(endsAt, anHour),
    pass: { phase, endsAt, isCancelled },
    offlineAllowanceDays: phase === "free_days" ? 0 : 7,
  };
}

test.each(["free_days", "paid"] as const)("%s names its true end, not the hour more", (phase) => {
  expect(stateAfter(1, monthly(phase))).toEqual({ kind: phase, endsAt, isCancelled: false });
  expect(stateAfter(1, monthly(phase, true))).toEqual({ kind: phase, endsAt, isCancelled: true });
});

test("in the hour of a payment the page waits for it", () => {
  expect(stateAfter(7 + anHour / 2, monthly("free_days")).kind).toBe("payment_due");
  expect(stateAfter(7 + anHour / 2, monthly("paid")).kind).toBe("payment_due");
});

test("without a signal the page asks for one, and never says that a payment failed", () => {
  expect(stateAfter(8, monthly("paid"))).toEqual({
    kind: "needs_signal",
    openUntil: daysAfter(endsAt, 7 + anHour),
  });
  expect(stateAfter(20, monthly("paid"))).toEqual({ kind: "needs_signal", openUntil: null });
  expect(stateAfter(8, monthly("free_days"))).toEqual({ kind: "needs_signal", openUntil: null });
});

test("a cancelled Pass is over at its end, also without a signal", () => {
  expect(stateAfter(8, monthly("paid", true))).toEqual({ kind: "ended", endedAt: endsAt });
  expect(stateAfter(20, monthly("free_days", true))).toEqual({ kind: "ended", endedAt: endsAt });
});

test("a refused payment is a Pass that nobody may buy a second time", () => {
  const state = stateAfter(1, {
    passEndedAt: day0,
    pass: { phase: "payment_refused", endsAt: day0, isCancelled: false },
  });
  expect(state).toEqual({ kind: "refused", refusedAt: day0 });
  expect(hasPass(state)).toBe(true);
});

test("a 90-day Pass from before runs to its end", () => {
  const old = { status: "thailand_pass", expiresAt: endsAt } as const;
  expect(stateAfter(1, old)).toEqual({ kind: "old_pass", endsAt });
  expect(stateAfter(8, old)).toEqual({ kind: "ended", endedAt: endsAt });
  expect(stateAfter(20, old)).toEqual({ kind: "ended", endedAt: endsAt });
});

test("somebody without a Pass may get one", () => {
  expect(stateAfter(0, {})).toEqual({ kind: "none" });
  expect(hasPass(stateAfter(0, { passEndedAt: day0 }))).toBe(false);
});

test.each([
  ["2026-12-28T10:00:00.000Z", "2027-01-28T10:00:00.000Z"],
  ["2027-01-31T10:00:00.000Z", "2027-02-28T10:00:00.000Z"],
  ["2027-08-31T10:00:00.000Z", "2027-09-30T10:00:00.000Z"],
])("a month after %s is %s", (from, to) => {
  expect(monthAfter(new Date(from)).toISOString()).toBe(to);
});

test("a day has its weekday and no comma", () => {
  expect(localDay(new Date("2027-01-03T12:00:00.000Z"))).toBe("Sunday 3 January");
});

test.each([
  ["2027-01-04T08:00:00.000Z", "2027-02-03T08:00:00.000Z"],
  ["2027-02-04T08:00:00.000Z", "2027-03-03T08:00:00.000Z"],
  ["2027-04-04T08:00:00.000Z", "2027-05-03T08:00:00.000Z"],
])(
  "Paddle tries a payment refused on %s until %s at the latest, before the next one",
  (from, to) => {
    expect(lastTryDay(new Date(from)).toISOString()).toBe(to);
  },
);
