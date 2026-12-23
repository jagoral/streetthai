import type { StreetThaiDb } from "@streetthai/db";
import { MS_PER_DAY, type OfflineEntitlementEvaluation } from "@streetthai/entitlements/client";
import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import type { Clock } from "./clock.ts";
import type { LearnerSession, SessionStore } from "./session-store.ts";

/**
 * Entitlement as screens render it. It leaves out `highWaterAt`, which moves with the clock on
 * every read and would make each `useSyncExternalStore` snapshot look like a change.
 */
export type EntitlementView = Omit<OfflineEntitlementEvaluation, "highWaterAt">;

/** Whether two reads of the Entitlement cache show the same access. */
export function sameEvaluation(a: EntitlementView, b: EntitlementView): boolean {
  return (
    a.status === b.status &&
    a.hasPaidAccess === b.hasPaidAccess &&
    a.inOfflineAllowance === b.inOfflineAllowance &&
    a.expiresAt?.getTime() === b.expiresAt?.getTime() &&
    a.passEndedAt?.getTime() === b.passEndedAt?.getTime() &&
    a.offlineAllowanceEndsAt?.getTime() === b.offlineAllowanceEndsAt?.getTime()
  );
}

/** The dates of the paid access that a screen shows. */
export interface AccessDates {
  /** When the active paid access ends, or `null` when none is active. */
  readonly activeUntil: Date | null;
  /** When the last Thailand Pass ended, also while the Offline Allowance still keeps it open. */
  readonly endedAt: Date | null;
}

export function accessDates(access: EntitlementView): AccessDates {
  const { status, inOfflineAllowance, expiresAt, passEndedAt } = access;
  return {
    activeUntil: inOfflineAllowance ? null : expiresAt,
    endedAt: inOfflineAllowance && status === "thailand_pass" ? expiresAt : passEndedAt,
  };
}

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
 * React hook subscribing to the signed-in `LearnerSession` from `SessionStore`. It answers signed out on
 * the server and until hydration ends, so the first render matches the server's HTML.
 */
export function useLearnerSession(sessionStore: SessionStore): LearnerSession | null {
  const subscribe = useCallback(
    (onChange: () => void) => sessionStore.subscribe(onChange),
    [sessionStore],
  );
  const read = useCallback(() => sessionStore.read(), [sessionStore]);
  return useSyncExternalStore(subscribe, read, signedOut);
}

/**
 * React hook reading the preloaded RxDB Entitlement cache and advancing monotonic `highWaterAt`
 * on mount against the injected `clock`.
 */
export function useOfflineEntitlement(db: StreetThaiDb, clock: Clock): EntitlementView {
  const cachedRef = useRef<EntitlementView | null>(null);
  const subscribe = useCallback(
    (onChange: () => void) => {
      const subscription = db.entitlement.subscribeChanges(onChange);
      return () => subscription.unsubscribe();
    },
    [db],
  );
  const read = useCallback(() => {
    const { highWaterAt: _, ...next } = db.readOfflineEntitlement(clock.now());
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

function signedOut(): null {
  return null;
}

const calendarDateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
