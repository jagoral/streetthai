import { describe, expect, test } from "vitest";
import {
  canExtendThailandPass,
  DEFAULT_ENTITLEMENT_CONFIG,
  evaluateOfflineEntitlement,
  INITIAL_ENTITLEMENT_STATE,
  MAX_BANKED_PASS_DAYS,
  MS_PER_DAY,
  OFFLINE_ALLOWANCE_DAYS,
  reconcileOfflineEntitlement,
  reduceEntitlement,
  resolveEffectiveEntitlement,
  THAILAND_PASS_DAYS,
  type EntitlementConfig,
  type EntitlementStatus,
  type OfflineEntitlementCache,
} from "../index.ts";

interface ModelState {
  serverNow: number;
  status: EntitlementStatus;
  expiresAt: number;
  pendingPasses: number;
  processedPasses: number;
  refundedPasses: number;
  isOnline: boolean;
  deviceNow: number;
  cachedStatus: EntitlementStatus;
  cachedExpiresAt: number;
  highWaterAt: number;
}

interface ServerOnlyState {
  serverNow: number;
  status: EntitlementStatus;
  expiresAt: number;
  pendingPasses: number;
  processedPasses: number;
  refundedPasses: number;
}

interface TransitionStep<S> {
  action: string;
  next: S;
}

const SCALED_PASS_DURATION = 2;
const SCALED_MAX_BANKED = 5;
const SCALED_OFFLINE_ALLOWANCE = 1;
const SCALED_MAX_PASS_TXNS = 3;

const scaledConfig: EntitlementConfig = {
  passDurationMs: SCALED_PASS_DURATION,
  maxBankedDurationMs: SCALED_MAX_BANKED,
  offlineAllowanceMs: SCALED_OFFLINE_ALLOWANCE,
};

const toDate = (tick: number) => new Date(tick);
const toNullableDate = (tick: number) => (tick === 0 ? null : new Date(tick));
const toTick = (date: Date | null) => (date === null ? 0 : date.getTime());

function toReducerState(s: ServerOnlyState) {
  return {
    status: s.status,
    expiresAt: toNullableDate(s.expiresAt),
    subscriptionActive: false,
  };
}

function toOfflineCache(s: ModelState): OfflineEntitlementCache {
  return {
    status: s.cachedStatus,
    expiresAt: toNullableDate(s.cachedExpiresAt),
    passEndedAt: null,
    checkedAt: toDate(0),
    highWaterAt: toDate(s.highWaterAt),
  };
}

function encodeServer(s: ServerOnlyState): string {
  return `${s.serverNow}|${s.status}|${s.expiresAt}|${s.pendingPasses}|${s.processedPasses}|${s.refundedPasses}`;
}

function encodeCoupled(s: ModelState): string {
  return `${encodeServer(s)}|${s.isOnline ? 1 : 0}|${s.deviceNow}|${s.cachedStatus}|${s.cachedExpiresAt}|${s.highWaterAt}`;
}

function offlinePaid(s: ModelState): boolean {
  return evaluateOfflineEntitlement(toOfflineCache(s), toDate(s.deviceNow), scaledConfig)
    .hasPaidAccess;
}

function clientPaid(s: ModelState): boolean {
  if (s.isOnline) {
    return resolveEffectiveEntitlement(
      {
        status: s.cachedStatus,
        expiresAt: toNullableDate(s.cachedExpiresAt),
        subscriptionActive: false,
      },
      toDate(s.serverNow),
    ).hasPaidAccess;
  }
  return offlinePaid(s);
}

function serverPaid(s: ServerOnlyState): boolean {
  return resolveEffectiveEntitlement(toReducerState(s), toDate(s.serverNow)).hasPaidAccess;
}

function check(condition: boolean, message: string) {
  if (!condition) throw new Error(message);
}

function assertServerInvariants(s: ServerOnlyState, context: string) {
  check(
    s.expiresAt <= s.serverNow + SCALED_MAX_BANKED,
    `BankedDaysCapped violated (${context}): expiresAt=${s.expiresAt} > serverNow=${s.serverNow} + ${SCALED_MAX_BANKED}`,
  );
  check(
    (s.status === "free") === (s.expiresAt === 0),
    `FreeIffZeroExpiry violated (${context}): status=${s.status}, expiresAt=${s.expiresAt}`,
  );
  check(
    s.status !== "free" || s.expiresAt <= s.serverNow,
    `NoFreeWithFutureExpiry violated (${context}): status=${s.status}, expiresAt=${s.expiresAt}`,
  );
}

function assertEndedPass(ended: ServerOnlyState, expiresAt: number, context: string) {
  for (const now of [expiresAt, expiresAt + 1, expiresAt + 100]) {
    const effective = resolveEffectiveEntitlement(
      { ...toReducerState(ended), status: "thailand_pass", expiresAt: toDate(expiresAt) },
      toDate(now),
    );
    check(
      !effective.hasPaidAccess && toTick(effective.passEndedAt) === expiresAt,
      `EndedPassKeepsItsDate violated (${context}): ended=${toTick(effective.passEndedAt)}, expiresAt=${expiresAt}, now=${now}`,
    );
  }
}

function assertServerActionProperties(
  prev: ServerOnlyState,
  step: TransitionStep<ServerOnlyState>,
) {
  const { next, action } = step;

  if (next.processedPasses === prev.processedPasses) {
    check(
      next.expiresAt <= prev.expiresAt,
      `PassNeverAutoRenews violated on ${action}: ${prev.expiresAt} -> ${next.expiresAt}`,
    );
  }

  if (action === "AdvanceServerTime" && prev.status === "thailand_pass" && next.status === "free") {
    assertEndedPass(next, prev.expiresAt, action);
  }

  if (next.refundedPasses > prev.refundedPasses) {
    check(
      next.expiresAt <= prev.expiresAt,
      `RefundClampsToNowAndNeverExtends violated on ${action}: ${prev.expiresAt} -> ${next.expiresAt}`,
    );
    if (prev.expiresAt > prev.serverNow + SCALED_PASS_DURATION) {
      check(
        next.expiresAt === prev.expiresAt - SCALED_PASS_DURATION,
        `Refund subtraction mismatch on ${action}: expected ${prev.expiresAt - SCALED_PASS_DURATION}, got ${next.expiresAt}`,
      );
    } else {
      check(
        next.status === "free" && next.expiresAt === 0,
        `Refund clamp mismatch on ${action}: expected free/0, got ${next.status}/${next.expiresAt}`,
      );
    }
  }
}

function assertCoupledInvariants(s: ModelState, context: string) {
  assertServerInvariants(s, context);
  const evaluation = evaluateOfflineEntitlement(
    toOfflineCache(s),
    toDate(s.deviceNow),
    scaledConfig,
  );
  check(
    evaluation.passEndedAt === null || !evaluation.hasPaidAccess,
    `EndedPassNeverGrantsAccess violated (${context}): status=${evaluation.status}`,
  );
  if (evaluation.hasPaidAccess) {
    check(
      s.cachedStatus !== "free" &&
        Math.max(s.deviceNow, s.highWaterAt) < s.cachedExpiresAt + SCALED_OFFLINE_ALLOWANCE,
      `OfflineAllowanceBounded violated (${context}): status=${s.cachedStatus}, effectiveNow=${Math.max(s.deviceNow, s.highWaterAt)}, cachedExpiresAt=${s.cachedExpiresAt}`,
    );
  }
}

function assertCoupledActionProperties(prev: ModelState, step: TransitionStep<ModelState>) {
  assertServerActionProperties(prev, step);
  const { next, action } = step;

  check(
    next.highWaterAt >= prev.highWaterAt,
    `HighWaterMonotonic violated on ${action}: ${prev.highWaterAt} -> ${next.highWaterAt}`,
  );

  if (!prev.isOnline && !next.isOnline && !offlinePaid(prev)) {
    check(
      !offlinePaid(next),
      `ClockRollbackCannotReviveOfflineAccess violated on ${action}: deviceNow ${prev.deviceNow} -> ${next.deviceNow}`,
    );
  }

  if (action === "SyncWithServer") {
    check(
      clientPaid(next) === serverPaid(next),
      `ReconnectReconcilesToServerTruth violated on ${action}: clientPaid=${clientPaid(next)}, serverPaid=${serverPaid(next)}`,
    );
  }
}

function serverSteps<S extends ServerOnlyState>(s: S, maxTime: number): TransitionStep<S>[] {
  const steps: TransitionStep<S>[] = [];
  const reducerState = toReducerState(s);

  if (s.pendingPasses + s.processedPasses < SCALED_MAX_PASS_TXNS) {
    steps.push({
      action: "PurchaseThailandPass",
      next: { ...s, pendingPasses: s.pendingPasses + 1 },
    });
  }

  if (s.pendingPasses > 0) {
    const res = reduceEntitlement(
      reducerState,
      { type: "thailand_pass.activated" },
      toDate(s.serverNow),
      scaledConfig,
    );
    steps.push({
      action: "ActivateThailandPass",
      next: {
        ...s,
        pendingPasses: s.pendingPasses - 1,
        processedPasses: s.processedPasses + 1,
        status: res.status,
        expiresAt: toTick(res.expiresAt),
      },
    });
  }

  if (s.refundedPasses < s.processedPasses) {
    const res = reduceEntitlement(
      reducerState,
      { type: "thailand_pass.refunded" },
      toDate(s.serverNow),
      scaledConfig,
    );
    steps.push({
      action: "RefundThailandPass",
      next: {
        ...s,
        refundedPasses: s.refundedPasses + 1,
        status: res.status,
        expiresAt: toTick(res.expiresAt),
      },
    });
  }

  if (s.serverNow < maxTime) {
    const nextNow = s.serverNow + 1;
    const advanced = reduceEntitlement(
      reducerState,
      { type: "time.advanced" },
      toDate(nextNow),
      scaledConfig,
    );
    steps.push({
      action: "AdvanceServerTime",
      next: {
        ...s,
        serverNow: nextNow,
        status: advanced.status,
        expiresAt: toTick(advanced.expiresAt),
      },
    });
  }

  return steps;
}

function coupledSteps(s: ModelState, maxTime: number): TransitionStep<ModelState>[] {
  const steps = serverSteps(s, maxTime);

  if (s.isOnline) {
    steps.push({
      action: "GoOffline",
      next: { ...s, isOnline: false },
    });
  }

  const effectiveServer = resolveEffectiveEntitlement(toReducerState(s), toDate(s.serverNow));
  const reconciled = reconcileOfflineEntitlement(
    toDate(s.highWaterAt),
    {
      status: effectiveServer.status,
      expiresAt: effectiveServer.expiresAt,
      passEndedAt: null,
      checkedAt: toDate(s.serverNow),
    },
    toDate(s.deviceNow),
  );
  steps.push({
    action: "SyncWithServer",
    next: {
      ...s,
      isOnline: true,
      cachedStatus: reconciled.status,
      cachedExpiresAt: toTick(reconciled.expiresAt),
      highWaterAt: toTick(reconciled.highWaterAt),
    },
  });

  if (s.highWaterAt < maxTime) {
    const nextDeviceNow = s.highWaterAt + 1;
    const evaluated = evaluateOfflineEntitlement(
      toOfflineCache(s),
      toDate(nextDeviceNow),
      scaledConfig,
    );
    steps.push({
      action: "DeviceClockAdvance",
      next: {
        ...s,
        deviceNow: nextDeviceNow,
        highWaterAt: toTick(evaluated.highWaterAt),
      },
    });
  }

  if (s.deviceNow > 0) {
    const rolled = evaluateOfflineEntitlement(toOfflineCache(s), toDate(0), scaledConfig);
    steps.push({
      action: "DeviceClockRollback",
      next: {
        ...s,
        deviceNow: 0,
        highWaterAt: toTick(rolled.highWaterAt),
      },
    });
  }

  return steps;
}

describe("Entitlements TLA+ formal correspondence", () => {
  test("exhaustive server reducer BFS at exact Entitlements.cfg bounds (MAX_TIME=5) satisfies all server invariants and properties", () => {
    const initial: ServerOnlyState = {
      serverNow: 0,
      status: INITIAL_ENTITLEMENT_STATE.status,
      expiresAt: toTick(INITIAL_ENTITLEMENT_STATE.expiresAt),
      pendingPasses: 0,
      processedPasses: 0,
      refundedPasses: 0,
    };

    const visited = new Set<string>([encodeServer(initial)]);
    const queue: ServerOnlyState[] = [initial];
    let head = 0;
    let transitionsChecked = 0;

    assertServerInvariants(initial, "Init");

    while (head < queue.length) {
      const current = queue[head];
      head += 1;
      if (current === undefined) break;

      for (const step of serverSteps(current, 5)) {
        transitionsChecked += 1;
        assertServerInvariants(step.next, step.action);
        assertServerActionProperties(current, step);

        const key = encodeServer(step.next);
        if (!visited.has(key)) {
          visited.add(key);
          queue.push(step.next);
        }
      }
    }

    expect(visited.size).toBeGreaterThan(200);
    expect(transitionsChecked).toBeGreaterThan(500);
  });

  test("exhaustive coupled server + offline device BFS (MAX_TIME=4) satisfies all offline allowance, rollback, and reconnect properties", () => {
    const initial: ModelState = {
      serverNow: 0,
      status: INITIAL_ENTITLEMENT_STATE.status,
      expiresAt: toTick(INITIAL_ENTITLEMENT_STATE.expiresAt),
      pendingPasses: 0,
      processedPasses: 0,
      refundedPasses: 0,
      isOnline: true,
      deviceNow: 0,
      cachedStatus: "free",
      cachedExpiresAt: 0,
      highWaterAt: 0,
    };

    const visited = new Set<string>([encodeCoupled(initial)]);
    const queue: ModelState[] = [initial];
    let head = 0;
    let transitionsChecked = 0;
    let rollbackAfterCutoffSeen = false;

    assertCoupledInvariants(initial, "Init");

    while (head < queue.length) {
      const current = queue[head];
      head += 1;
      if (current === undefined) break;

      for (const step of coupledSteps(current, 4)) {
        transitionsChecked += 1;
        assertCoupledInvariants(step.next, step.action);
        assertCoupledActionProperties(current, step);

        if (
          step.action === "DeviceClockRollback" &&
          !current.isOnline &&
          current.cachedStatus !== "free" &&
          !offlinePaid(current)
        ) {
          rollbackAfterCutoffSeen = true;
        }

        const key = encodeCoupled(step.next);
        if (!visited.has(key)) {
          visited.add(key);
          queue.push(step.next);
        }
      }
    }

    expect(visited.size).toBeGreaterThan(10_000);
    expect(transitionsChecked).toBeGreaterThan(50_000);
    expect(rollbackAfterCutoffSeen).toBe(true);
  });

  test("a Thailand Pass is sold exactly when it adds all of its 90 days, however late its webhook lands", () => {
    const now = Date.UTC(2026, 5, 1, 12, 0, 0);
    const hour = MS_PER_DAY / 24;
    const pass = THAILAND_PASS_DAYS * MS_PER_DAY;
    const boundary = (MAX_BANKED_PASS_DAYS - THAILAND_PASS_DAYS) * MS_PER_DAY;
    const hourly = Array.from({ length: MAX_BANKED_PASS_DAYS * 24 }, (_, i) => (i + 1) * hour);
    let sold = 0;

    for (const left of [...hourly, boundary - 1, boundary, boundary + 1]) {
      const expiresAt = new Date(now + left);
      const active = { status: "thailand_pass", expiresAt, subscriptionActive: false } as const;
      const addedAfter = (delay: number) => {
        const landsAt = now + delay;
        const state = reduceEntitlement(
          active,
          { type: "thailand_pass.activated" },
          new Date(landsAt),
        );
        return toTick(state.expiresAt) - Math.max(landsAt, expiresAt.getTime());
      };

      const isSold = canExtendThailandPass(expiresAt, new Date(now));
      check(isSold === (addedAfter(0) === pass), `sold=${isSold} with ${left} ms left`);
      if (isSold) {
        sold += 1;
        for (const delay of [1, hour, 3 * MS_PER_DAY, 400 * MS_PER_DAY]) {
          check(addedAfter(delay) === pass, `a webhook ${delay} ms late lost paid days`);
        }
      }
    }

    expect(sold).toBe(275 * 24 + 2);
  });

  test("production-scale constants (90d pass, 365d cap, 7d Offline Allowance) preserve exact boundaries", () => {
    expect(DEFAULT_ENTITLEMENT_CONFIG).toEqual({
      passDurationMs: THAILAND_PASS_DAYS * MS_PER_DAY,
      maxBankedDurationMs: MAX_BANKED_PASS_DAYS * MS_PER_DAY,
      offlineAllowanceMs: OFFLINE_ALLOWANCE_DAYS * MS_PER_DAY,
    });

    const epochMs = Date.UTC(2026, 5, 1, 12, 0, 0);
    const at = (offsetMs: number) => new Date(epochMs + offsetMs);

    let state = INITIAL_ENTITLEMENT_STATE;
    for (let i = 0; i < 6; i += 1) {
      const next = reduceEntitlement(state, { type: "thailand_pass.activated" }, at(0));
      state = next;
      expect(state.expiresAt?.getTime()).toBeLessThanOrEqual(epochMs + 365 * MS_PER_DAY);
    }
    expect(state.expiresAt).toEqual(at(365 * MS_PER_DAY));

    const cache = reconcileOfflineEntitlement(
      null,
      { status: state.status, expiresAt: state.expiresAt, passEndedAt: null, checkedAt: at(0) },
      at(0),
    );
    const justBeforeCutoff = evaluateOfflineEntitlement(cache, at(372 * MS_PER_DAY - 1));
    expect(justBeforeCutoff.hasPaidAccess).toBe(true);
    expect(justBeforeCutoff.inOfflineAllowance).toBe(true);

    const exactCutoff = evaluateOfflineEntitlement(
      { ...cache, highWaterAt: justBeforeCutoff.highWaterAt },
      at(372 * MS_PER_DAY),
    );
    expect(exactCutoff.hasPaidAccess).toBe(false);

    const rolledBack = evaluateOfflineEntitlement(
      { ...cache, highWaterAt: exactCutoff.highWaterAt },
      at(0),
    );
    expect(rolledBack.hasPaidAccess).toBe(false);
    expect(rolledBack.highWaterAt).toEqual(at(372 * MS_PER_DAY));
  });
});
