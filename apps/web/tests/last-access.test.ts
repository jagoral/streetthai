import { expect, test } from "vitest";
import { createLastAccess, lastAccessKey } from "../src/billing/last-access.ts";
import { createSessionStore, type LearnerSession } from "../src/billing/session-store.ts";
import type { EntitlementView } from "../src/billing/use-entitlement.ts";

const now = new Date("2026-12-24T09:00:00.000Z");
const learner: LearnerSession = { learnerId: "learner-1", email: "a@example.com", token: "t" };
const none: EntitlementView = {
  status: "free",
  hasPaidAccess: false,
  inOfflineAllowance: false,
  expiresAt: null,
  offlineAllowanceEndsAt: null,
  passEndedAt: null,
};
const active: EntitlementView = {
  ...none,
  status: "thailand_pass",
  hasPaidAccess: true,
  expiresAt: new Date("2027-01-20T00:00:00.000Z"),
  offlineAllowanceEndsAt: new Date("2026-12-31T00:00:00.000Z"),
};

test("a device that knows nothing says nothing", () => {
  expect(device().last.read()).toBeUndefined();
});

test("the last access of the same Learner comes back, with the day a Pass ended", () => {
  const ended = { ...none, passEndedAt: new Date("2026-12-20T00:00:00.000Z") };
  for (const [seen, shown] of [
    [none, { hasPaidAccess: false, passEndedAt: null }],
    [ended, { hasPaidAccess: false, passEndedAt: ended.passEndedAt }],
    [active, { hasPaidAccess: true, passEndedAt: null }],
  ] as const) {
    const { last } = device();
    last.remember(seen);
    expect(last.read()).toEqual(shown);
  }
});

test("paid access is shown no longer than the device may use it without the server", () => {
  const { last, at } = device();
  last.remember(active);
  at.now = new Date("2026-12-30T23:59:59.999Z");
  expect(last.read()?.hasPaidAccess).toBe(true);
  at.now = new Date("2026-12-31T00:00:00.000Z");
  expect(last.read()).toBeUndefined();
});

test("another Learner, or nobody signed in, sees nothing of it", () => {
  const { last, session } = device();
  last.remember(active);
  for (const other of [null, { ...learner, learnerId: "learner-2" }]) {
    session.write(other);
    expect(last.read()).toBeUndefined();
  }
});

test("a broken note, or a browser that blocks storage, counts as knowing nothing", () => {
  for (const broken of ["", "{", "null", "[]", '{"learnerId":"learner-1","paidUntil":"soon"}']) {
    const { last, kept } = device();
    kept.set(lastAccessKey, broken);
    expect(last.read()).toBeUndefined();
  }
  const blocked = createLastAccess({
    openStorage: () => {
      throw new Error("blocked");
    },
    session: createSessionStore(),
    clock: { now: () => now },
  });
  blocked.remember(active);
  expect(blocked.read()).toBeUndefined();
});

function device() {
  const kept = new Map<string, string>();
  const session = createSessionStore();
  session.write(learner);
  const at = { now };
  const last = createLastAccess({
    openStorage: () => ({
      getItem: (key) => kept.get(key) ?? null,
      setItem: (key, value) => void kept.set(key, value),
    }),
    session,
    clock: { now: () => at.now },
  });
  return { last, kept, at, session };
}
