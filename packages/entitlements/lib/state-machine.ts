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
});

export type CheckoutConfig = z.infer<typeof checkoutConfigSchema>;

/**
 * Wire response shape for `GET /api/v1/learner/entitlement`.
 */
export const entitlementSnapshotSchema = z.object({
  status: entitlementStatusSchema,
  expiresAt: z.nullable(z.iso.datetime()),
  passEndedAt: z.nullable(z.iso.datetime()),
  checkedAt: z.iso.datetime(),
  subscriptionActive: z.boolean(),
  offlineAllowanceDays: z.int().check(z.positive()),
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
  | { readonly type: "subscription.activated"; readonly periodEndsAt: Date }
  | { readonly type: "subscription.renewed"; readonly periodEndsAt: Date }
  | { readonly type: "subscription.canceled" }
  | { readonly type: "time.advanced" };

/**
 * Outcome of one pure Entitlement reducer transition.
 */
export interface EntitlementTransitionResult {
  state: EntitlementState;
  concurrentAnomaly: boolean;
}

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
    passEndedAt: state.status === "thailand_pass" ? state.expiresAt : null,
  };
}

/**
 * Pure Entitlement state-machine reducer corresponding to `specs/tla/Entitlements.tla`.
 * Handles `+90d` Thailand Pass stacking capped at 365 banked days, `-90d` refund clamped to `now`,
 * Subscription activation/renewal/cancellation, and concurrent Pass + Subscription expiry
 * preservation with anomaly signaling.
 */
export function reduceEntitlement(
  state: EntitlementState,
  event: EntitlementTransitionEvent,
  now: Date,
  config: EntitlementConfig = DEFAULT_ENTITLEMENT_CONFIG,
): EntitlementTransitionResult {
  const nowMs = now.getTime();
  const effective = resolveEffectiveEntitlement(state, now);
  const currentExpiryMs = effective.expiresAt?.getTime() ?? 0;

  switch (event.type) {
    case "time.advanced": {
      return {
        state: {
          status: effective.status,
          expiresAt: effective.expiresAt,
          subscriptionActive: state.subscriptionActive,
        },
        concurrentAnomaly: false,
      };
    }

    case "thailand_pass.activated": {
      if (effective.status === "subscription" && currentExpiryMs > nowMs) {
        const nextExpiryMs = Math.max(currentExpiryMs, nowMs + config.passDurationMs);
        const nextStatus: EntitlementStatus = state.subscriptionActive
          ? "subscription"
          : "thailand_pass";
        return {
          state: {
            status: nextStatus,
            expiresAt: new Date(nextExpiryMs),
            subscriptionActive: state.subscriptionActive,
          },
          concurrentAnomaly: true,
        };
      }

      const baseMs = Math.max(nowMs, currentExpiryMs);
      const stackedMs = Math.min(
        nowMs + config.maxBankedDurationMs,
        baseMs + config.passDurationMs,
      );
      return {
        state: {
          status: "thailand_pass",
          expiresAt: new Date(stackedMs),
          subscriptionActive: state.subscriptionActive,
        },
        concurrentAnomaly: false,
      };
    }

    case "thailand_pass.refunded": {
      if (effective.hasPaidAccess && currentExpiryMs > nowMs) {
        const reducedMs = Math.max(nowMs, currentExpiryMs - config.passDurationMs);
        if (reducedMs > nowMs) {
          return {
            state: {
              status: effective.status,
              expiresAt: new Date(reducedMs),
              subscriptionActive: state.subscriptionActive,
            },
            concurrentAnomaly: false,
          };
        }
      }
      return {
        state: {
          status: "free",
          expiresAt: null,
          subscriptionActive: state.subscriptionActive,
        },
        concurrentAnomaly: false,
      };
    }

    case "subscription.activated":
    case "subscription.renewed": {
      const isActivePass = effective.status === "thailand_pass" && currentExpiryMs > nowMs;
      const nextExpiryMs = Math.max(currentExpiryMs, event.periodEndsAt.getTime());
      if (nextExpiryMs <= nowMs) {
        return {
          state: {
            status: "free",
            expiresAt: null,
            subscriptionActive: true,
          },
          concurrentAnomaly: isActivePass,
        };
      }
      return {
        state: {
          status: "subscription",
          expiresAt: new Date(nextExpiryMs),
          subscriptionActive: true,
        },
        concurrentAnomaly: isActivePass,
      };
    }

    case "subscription.canceled": {
      return {
        state: {
          status: effective.status,
          expiresAt: effective.expiresAt,
          subscriptionActive: false,
        },
        concurrentAnomaly: false,
      };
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
