import { useHydrated } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { SettingStorage } from "../audio/click-sounds-setting.ts";
import type { AccessStore } from "./access-store.ts";
import type { BillingApiClient } from "./api-client.ts";
import type { Clock } from "./clock.ts";
import { parseKeptAccess } from "./last-access.parse.ts";
import type { EntitlementView } from "./use-entitlement.ts";

/** The part of the Learner's access that the list of Topics shows. */
export type ListAccess = Pick<EntitlementView, "hasPaidAccess" | "passEndedAt"> &
  Partial<Pick<EntitlementView, "pass">>;

/**
 * The last access that this device knew, for the first moment of Home and of the list of Topics. It only
 * decides what they draw: what opens and plays always waits for the `AccessStore`. It keeps paid access,
 * and "free" only when the server said so.
 */
export interface LastAccess {
  /** Nothing when the device knows nothing about this Learner, or when the paid time has run out. */
  read(): ListAccess | undefined;
}

export interface LastAccessOptions {
  readonly access: Pick<AccessStore, "read" | "isConfirmed" | "subscribe">;
  readonly openStorage: () => SettingStorage;
  readonly session: BillingApiClient["session"];
  readonly clock: Pick<Clock, "now">;
}

export const lastAccessKey = "streetthai.last-access.v1";

export function createLastAccess({
  access,
  openStorage,
  session,
  clock,
}: LastAccessOptions): LastAccess {
  const learnerId = () => session.read()?.learnerId ?? null;

  function readKept() {
    try {
      return parseKeptAccess(openStorage().getItem(lastAccessKey));
    } catch {
      return undefined;
    }
  }

  let remembered: string | undefined;
  function remember({
    hasPaidAccess,
    offlineAllowanceEndsAt,
    expiresAt,
    passEndedAt,
  }: EntitlementView) {
    const until = hasPaidAccess ? (offlineAllowanceEndsAt ?? expiresAt) : null;
    if (hasPaidAccess && until === null) return;
    const kept = JSON.stringify({
      learnerId: learnerId(),
      paidUntil: until?.toISOString() ?? null,
      endedAt: passEndedAt?.toISOString() ?? null,
    });
    if (kept === remembered) return;
    remembered = kept;
    try {
      openStorage().setItem(lastAccessKey, kept);
    } catch {
      return;
    }
  }

  access.subscribe(() => {
    const now = access.read();
    if (now !== undefined && (now.hasPaidAccess || access.isConfirmed())) remember(now);
  });

  return {
    read() {
      const kept = readKept();
      if (kept === undefined || kept.learnerId !== learnerId()) return undefined;
      const { paidUntil, endedAt } = kept;
      if (paidUntil === null) {
        return { hasPaidAccess: false, passEndedAt: endedAt === null ? null : new Date(endedAt) };
      }
      return new Date(paidUntil) > clock.now()
        ? { hasPaidAccess: true, passEndedAt: null }
        : undefined;
    },
  };
}

/** The access that a list of Topics draws: the current one, or the last one this device knew. */
export function useListAccess(
  access: EntitlementView | undefined,
  last: LastAccess,
): ListAccess | undefined {
  const hydrated = useHydrated();
  return access ?? (hydrated ? last.read() : undefined);
}

/**
 * The access that the page of a Topic draws. While the current one is not known, a Learner who had none
 * the last time sees the locked Topic at once. Paid access always waits, because it opens and plays.
 */
export function useTopicAccess(
  access: EntitlementView | undefined,
  last: LastAccess,
): ListAccess | undefined {
  const known = useListAccess(access, last);
  return access ?? (known?.hasPaidAccess === false ? known : undefined);
}

/** How long a screen waits for the access of a Learner who had paid access here before. */
export const PAID_ACCESS_WAIT_MS = 2_000;

/**
 * Whether a screen should wait before it shows a Learner without paid access: the current access is not
 * known yet, and this device last knew paid access. It ends after two seconds.
 */
export function useAwaitsPaidAccess(
  access: EntitlementView | undefined,
  last: LastAccess,
  clock: Pick<Clock, "sleep">,
): boolean {
  const hydrated = useHydrated();
  const [isLate, setIsLate] = useState(false);
  const isUnknown = access === undefined;
  useEffect(() => {
    if (!isUnknown) return;
    let isCurrent = true;
    void clock.sleep(PAID_ACCESS_WAIT_MS).then(() => {
      if (isCurrent) setIsLate(true);
    });
    return () => {
      isCurrent = false;
    };
  }, [clock, isUnknown]);
  return isUnknown && !isLate && hydrated && last.read()?.hasPaidAccess === true;
}
