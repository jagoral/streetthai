import { useHydrated } from "@tanstack/react-router";
import { useEffect } from "react";
import type { SettingStorage } from "../audio/click-sounds-setting.ts";
import { useAccess, type AccessStore } from "./access-store.ts";
import type { BillingApiClient } from "./api-client.ts";
import type { Clock } from "./clock.ts";
import { parseKeptAccess } from "./last-access.parse.ts";
import type { EntitlementView } from "./use-entitlement.ts";

/** The part of the Learner's access that the list of Topics shows. */
export type ListAccess = Pick<EntitlementView, "hasPaidAccess" | "passEndedAt">;

/**
 * The last access that this device knew, for the first moment of the list of Topics. It only draws the
 * list: what opens and plays always waits for the `AccessStore`.
 */
export interface LastAccess {
  /** Nothing when the device knows nothing about this Learner, or when the paid time has run out. */
  read(): ListAccess | undefined;
  remember(access: EntitlementView): void;
}

export interface LastAccessOptions {
  readonly openStorage: () => SettingStorage;
  readonly session: BillingApiClient["session"];
  readonly clock: Pick<Clock, "now">;
}

export const lastAccessKey = "streetthai.last-access.v1";

export function createLastAccess({ openStorage, session, clock }: LastAccessOptions): LastAccess {
  const learnerId = () => session.read()?.learnerId ?? null;

  function readKept() {
    try {
      return parseKeptAccess(openStorage().getItem(lastAccessKey));
    } catch {
      return undefined;
    }
  }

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
    remember({ hasPaidAccess, offlineAllowanceEndsAt, expiresAt, passEndedAt }) {
      const until = hasPaidAccess ? (offlineAllowanceEndsAt ?? expiresAt) : null;
      if (hasPaidAccess && until === null) return;
      const kept = JSON.stringify({
        learnerId: learnerId(),
        paidUntil: until?.toISOString() ?? null,
        endedAt: passEndedAt?.toISOString() ?? null,
      });
      try {
        openStorage().setItem(lastAccessKey, kept);
      } catch {
        return;
      }
    },
  };
}

/** The access that a list of Topics draws: the current one, or the last one this device knew. */
export function useListAccess(store: AccessStore, last: LastAccess): ListAccess | undefined {
  const access = useAccess(store);
  const hydrated = useHydrated();
  useEffect(() => {
    if (access !== undefined) last.remember(access);
  }, [access, last]);
  return access ?? (hydrated ? last.read() : undefined);
}
