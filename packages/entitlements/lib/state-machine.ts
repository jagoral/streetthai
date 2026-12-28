import * as z from "zod/mini";

export const MS_PER_DAY = 86_400_000;
export const THAILAND_PASS_DAYS = 90;
export const MAX_BANKED_PASS_DAYS = 365;
export const OFFLINE_ALLOWANCE_DAYS = 7;

/**
 * Closed union of Entitlement access states matching `specs/tla/Entitlements.tla`.
 */
export const entitlementStatuses = ["free", "thailand_pass", "subscription"] as const;

export type EntitlementStatus = (typeof entitlementStatuses)[number];

export type PaidEntitlementStatus = Exclude<EntitlementStatus, "free">;

export const entitlementStatusSchema = z.enum(entitlementStatuses);

/**
 * Public Paddle runtime environments served by `GET /api/v1/checkout/config`.
 */
export const paddleEnvironments = ["sandbox", "production"] as const;

export type PaddleEnvironment = (typeof paddleEnvironments)[number];

export const paddleEnvironmentSchema = z.enum(paddleEnvironments);

/**
 * Public Paddle price IDs for the three Gate 3 offerings.
 */
export const paddlePriceIdsSchema = z.object({
  pass90d: z.string().check(z.minLength(1)),
  monthly: z.string().check(z.minLength(1)),
  annual: z.string().check(z.minLength(1)),
});

export type PaddlePriceIds = z.infer<typeof paddlePriceIdsSchema>;

/**
 * Runtime public Paddle configuration returned by `GET /api/v1/checkout/config`.
 */
export const checkoutConfigSchema = z.object({
  environment: paddleEnvironmentSchema,
  clientToken: z.string().check(z.minLength(1)),
  prices: paddlePriceIdsSchema,
  isMonthlyPassOffered: z.optional(z.boolean()),
});

export type CheckoutConfig = z.infer<typeof checkoutConfigSchema>;

/** What the pages say about the monthly Thailand Pass. */
export const passSnapshotSchema = z.object({
  phase: z.enum(["free_days", "paid", "payment_refused", "ended"]),
  /** The end of the free days or of the paid month, and the hour of the next payment without a cancel. */
  endsAt: z.nullable(z.iso.datetime()),
  isCancelled: z.boolean(),
});

export type PassSnapshot = z.infer<typeof passSnapshotSchema>;

/**
 * Wire response shape for `GET /api/v1/learner/entitlement`.
 */
export const entitlementSnapshotSchema = z.object({
  status: entitlementStatusSchema,
  expiresAt: z.nullable(z.iso.datetime()),
  passEndedAt: z.nullable(z.iso.datetime()),
  checkedAt: z.iso.datetime(),
  subscriptionActive: z.boolean(),
  offlineAllowanceDays: z.int().check(z.nonnegative()),
  pass: z.optional(z.nullable(passSnapshotSchema)),
  /** How many days a new checkout of the monthly Pass has free. */
  freeDays: z.optional(z.int().check(z.nonnegative())),
});

export type EntitlementSnapshot = z.infer<typeof entitlementSnapshotSchema>;

/**
 * Serialized RxDB offline Entitlement cache document shape.
 */
export const offlineEntitlementCacheSchema = z.object({
  status: entitlementStatusSchema,
  expiresAt: z.nullable(z.iso.datetime()),
  passEndedAt: z.nullable(z.iso.datetime()),
  checkedAt: z.iso.datetime(),
  highWaterAt: z.iso.datetime(),
});

export type SerializedOfflineEntitlementCache = z.infer<typeof offlineEntitlementCacheSchema>;

/**
 * Duration bounds governing Thailand Pass stacking and Offline Allowance.
 */
export interface EntitlementConfig {
  passDurationMs: number;
  maxBankedDurationMs: number;
  offlineAllowanceMs: number;
}

export const DEFAULT_ENTITLEMENT_CONFIG: EntitlementConfig = {
  passDurationMs: THAILAND_PASS_DAYS * MS_PER_DAY,
  maxBankedDurationMs: MAX_BANKED_PASS_DAYS * MS_PER_DAY,
  offlineAllowanceMs: OFFLINE_ALLOWANCE_DAYS * MS_PER_DAY,
};

/**
 * Server-authoritative Entitlement state for one Learner.
 */
export interface EntitlementState {
  status: EntitlementStatus;
  expiresAt: Date | null;
  subscriptionActive: boolean;
}

export const INITIAL_ENTITLEMENT_STATE: EntitlementState = {
  status: "free",
  expiresAt: null,
  subscriptionActive: false,
};

/**
 * Effective Entitlement evaluated at an authoritative server instant.
 */
export interface EffectiveEntitlement {
  status: EntitlementStatus;
  expiresAt: Date | null;
  hasPaidAccess: boolean;
  /** When the last Thailand Pass ended, or `null` with paid access, without one or after a refund. */
  passEndedAt: Date | null;
}

/**
 * Domain transitions accepted by the pure Entitlement reducer.
 */
export type EntitlementTransitionEvent =
  | { readonly type: "thailand_pass.activated" }
  | { readonly type: "thailand_pass.refunded" }
  | { readonly type: "time.advanced" };

/**
 * Server snapshot handed to `reconcileOfflineEntitlement` on reconnect or poll.
 */
export interface EntitlementSnapshotInput {
  status: EntitlementStatus;
  expiresAt: Date | null;
  passEndedAt: Date | null;
  checkedAt: Date;
}

/**
 * On-device Entitlement cache with monotonic `highWaterAt` clock floor.
 */
export interface OfflineEntitlementCache {
  status: EntitlementStatus;
  expiresAt: Date | null;
  passEndedAt: Date | null;
  checkedAt: Date;
  highWaterAt: Date;
}

/**
 * Result of evaluating an on-device Entitlement cache against an untrusted `deviceNow`.
 */
export interface OfflineEntitlementEvaluation {
  status: EntitlementStatus;
  hasPaidAccess: boolean;
  inOfflineAllowance: boolean;
  expiresAt: Date | null;
  offlineAllowanceEndsAt: Date | null;
  /** When the last Thailand Pass ended. It stays `null` while the Offline Allowance keeps access. */
  passEndedAt: Date | null;
  highWaterAt: Date;
}

/**
 * Whether one more Thailand Pass is for sale: only while all of its days fit under the banked
 * maximum, so nobody pays for days that the cap in `reduceEntitlement` cuts off.
 */
export function canExtendThailandPass(
  expiresAt: Date,
  now: Date,
  config: EntitlementConfig = DEFAULT_ENTITLEMENT_CONFIG,
): boolean {
  return expiresAt.getTime() + config.passDurationMs <= now.getTime() + config.maxBankedDurationMs;
}

/**
 * Computes effective server Entitlement access at `now`, normalizing expired paid states to `free`
 * and keeping the date an expired Thailand Pass ended.
 */
export function resolveEffectiveEntitlement(
  state: EntitlementState,
  now: Date,
): EffectiveEntitlement {
  if (
    state.status !== "free" &&
    state.expiresAt !== null &&
    now.getTime() < state.expiresAt.getTime()
  ) {
    return {
      status: state.status,
      expiresAt: state.expiresAt,
      hasPaidAccess: true,
      passEndedAt: null,
    };
  }
  return {
    status: "free",
    expiresAt: null,
    hasPaidAccess: false,
    passEndedAt: state.status === "free" ? null : state.expiresAt,
  };
}

/**
 * Pure state machine of the 90-day Thailand Pass, corresponding to `specs/tla/Entitlements.tla`: `+90d`
 * stacking capped at 365 banked days, and a `-90d` refund clamped to `now`. The monthly Pass follows Paddle
 * instead, by the rules in `monthly-pass.ts`.
 */
export function reduceEntitlement(
  state: EntitlementState,
  event: EntitlementTransitionEvent,
  now: Date,
  config: EntitlementConfig = DEFAULT_ENTITLEMENT_CONFIG,
): EntitlementState {
  const nowMs = now.getTime();
  const { status, expiresAt } = resolveEffectiveEntitlement(state, now);
  const { subscriptionActive } = state;
  const currentExpiryMs = expiresAt?.getTime() ?? 0;

  switch (event.type) {
    case "time.advanced":
      return { status, expiresAt, subscriptionActive };

    case "thailand_pass.activated": {
      const stackedMs = Math.min(
        nowMs + config.maxBankedDurationMs,
        Math.max(nowMs, currentExpiryMs) + config.passDurationMs,
      );
      return { status: "thailand_pass", expiresAt: new Date(stackedMs), subscriptionActive };
    }

    case "thailand_pass.refunded": {
      const reducedMs = currentExpiryMs - config.passDurationMs;
      return reducedMs > nowMs
        ? { status, expiresAt: new Date(reducedMs), subscriptionActive }
        : { status: "free", expiresAt: null, subscriptionActive };
    }
  }
}

/**
 * Reconciles the local Entitlement cache immediately to server truth from
 * `GET /api/v1/learner/entitlement`, advancing the monotonic `highWaterAt` clock floor.
 */
export function reconcileOfflineEntitlement(
  previousHighWaterAt: Date | null,
  snapshot: EntitlementSnapshotInput,
  deviceNow: Date,
): OfflineEntitlementCache {
  const effective = resolveEffectiveEntitlement(
    {
      status: snapshot.status,
      expiresAt: snapshot.expiresAt,
      subscriptionActive: snapshot.status === "subscription",
    },
    snapshot.checkedAt,
  );
  const highWaterMs = Math.max(
    previousHighWaterAt?.getTime() ?? 0,
    snapshot.checkedAt.getTime(),
    deviceNow.getTime(),
  );
  return {
    status: effective.status,
    expiresAt: effective.expiresAt,
    passEndedAt: effective.hasPaidAccess ? null : (effective.passEndedAt ?? snapshot.passEndedAt),
    checkedAt: snapshot.checkedAt,
    highWaterAt: new Date(highWaterMs),
  };
}

/**
 * Evaluates cached Entitlement offline using `expiresAt + offlineAllowance` against the monotonic
 * `max(deviceNow, highWaterAt, checkedAt)` clock floor so backward clock jumps cannot extend or
 * revive access.
 */
export function evaluateOfflineEntitlement(
  cache: OfflineEntitlementCache,
  deviceNow: Date,
  config: EntitlementConfig = DEFAULT_ENTITLEMENT_CONFIG,
): OfflineEntitlementEvaluation {
  const highWaterMs = Math.max(
    cache.highWaterAt.getTime(),
    cache.checkedAt.getTime(),
    deviceNow.getTime(),
  );
  const highWaterAt = new Date(highWaterMs);

  if (cache.status === "free" || cache.expiresAt === null) {
    return {
      status: "free",
      hasPaidAccess: false,
      inOfflineAllowance: false,
      expiresAt: null,
      offlineAllowanceEndsAt: null,
      passEndedAt: cache.passEndedAt,
      highWaterAt,
    };
  }

  const expiryMs = cache.expiresAt.getTime();
  const allowanceEndMs = expiryMs + config.offlineAllowanceMs;

  if (highWaterMs < expiryMs) {
    return {
      status: cache.status,
      hasPaidAccess: true,
      inOfflineAllowance: false,
      expiresAt: cache.expiresAt,
      offlineAllowanceEndsAt: new Date(allowanceEndMs),
      passEndedAt: null,
      highWaterAt,
    };
  }

  if (highWaterMs < allowanceEndMs) {
    return {
      status: cache.status,
      hasPaidAccess: true,
      inOfflineAllowance: true,
      expiresAt: cache.expiresAt,
      offlineAllowanceEndsAt: new Date(allowanceEndMs),
      passEndedAt: null,
      highWaterAt,
    };
  }

  return {
    status: "free",
    hasPaidAccess: false,
    inOfflineAllowance: false,
    expiresAt: null,
    offlineAllowanceEndsAt: null,
    passEndedAt: cache.status === "thailand_pass" ? cache.expiresAt : null,
    highWaterAt,
  };
}
