import type { StreetThaiDb } from "@streetthai/db";
import { MS_PER_DAY, type OfflineEntitlementEvaluation } from "@streetthai/entitlements/client";
import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import type { Clock } from "./clock.ts";
import type { LearnerSession, SessionStore } from "./session-store.ts";

/**
 * Formats an instant in UTC as a concise day + short month label matching Paper (for example `"6 Feb"`).
 */
export function formatCalendarDate(date: Date): string {
  return calendarDateFormatter.format(date);
}

/**
 * Whole days remaining from `now` until `expiresAt`, rounded up to at least `0`.
 */
export function remainingCalendarDays(expiresAt: Date, now: Date): number {
  const diffMs = expiresAt.getTime() - now.getTime();
  if (diffMs <= 0) {
    return 0;
  }
  return Math.ceil(diffMs / MS_PER_DAY);
}

/**
 * React hook subscribing to the signed-in `LearnerSession` from `SessionStore`.
 */
export function useLearnerSession(sessionStore: SessionStore): LearnerSession | null {
  const subscribe = useCallback(
    (onChange: () => void) => sessionStore.subscribe(onChange),
    [sessionStore],
  );
  const read = useCallback(() => sessionStore.read(), [sessionStore]);
  return useSyncExternalStore(subscribe, read, read);
}

/**
 * React hook reading the preloaded RxDB Entitlement cache and advancing monotonic `highWaterAt`
 * on mount against the injected `clock`.
 */
export function useOfflineEntitlement(
  db: StreetThaiDb,
  clock: Clock,
): OfflineEntitlementEvaluation {
  const cachedRef = useRef<OfflineEntitlementEvaluation | null>(null);
  const subscribe = useCallback(
    (onChange: () => void) => {
      const subscription = db.entitlement.subscribeChanges(onChange);
      return () => subscription.unsubscribe();
    },
    [db],
  );
  const read = useCallback(() => {
    const next = db.readOfflineEntitlement(clock.now());
    const prev = cachedRef.current;
    if (prev !== null && sameEvaluation(prev, next)) {
      return prev;
    }
    cachedRef.current = next;
    return next;
  }, [db, clock]);

  useEffect(() => {
    void db.evaluateEntitlement(clock.now());
  }, [db, clock]);

  return useSyncExternalStore(subscribe, read, read);
}

const calendarDateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

function sameEvaluation(a: OfflineEntitlementEvaluation, b: OfflineEntitlementEvaluation): boolean {
  return (
    a.status === b.status &&
    a.hasPaidAccess === b.hasPaidAccess &&
    a.inOfflineAllowance === b.inOfflineAllowance &&
    a.expiresAt?.getTime() === b.expiresAt?.getTime() &&
    a.offlineAllowanceEndsAt?.getTime() === b.offlineAllowanceEndsAt?.getTime() &&
    a.highWaterAt.getTime() === b.highWaterAt.getTime()
  );
}
