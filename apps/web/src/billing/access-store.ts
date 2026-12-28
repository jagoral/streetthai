import type { StreetThaiDb } from "@streetthai/db";
import { useCallback, useEffect, useSyncExternalStore } from "react";
import type { DbConnection } from "../db/use-street-thai-db.ts";
import type { BillingApiClient } from "./api-client.ts";
import type { Clock } from "./clock.ts";
import { refreshEntitlementFromServer } from "./entitlement-sync.ts";
import { sameEvaluation, type EntitlementView } from "./use-entitlement.ts";

/** How long a signed-in Learner without paid access waits for the server before locks show. */
export const ACCESS_ANSWER_TIMEOUT_MS = 3_000;

export interface AccessStoreOptions {
  readonly connection: DbConnection;
  readonly billingApi: BillingApiClient;
  readonly clock: Clock;
}

/**
 * The Learner's access for screens that lock phrases, shared by every screen so that going back to a
 * list shows it whole at once.
 */
export interface AccessStore {
  /**
   * The current access, or `undefined` while the app does not know it. A signed-in Learner whose phone
   * holds no paid access stays unknown until the server answers, so locks never flash for someone who
   * paid on another phone.
   */
  read(): EntitlementView | undefined;
  /**
   * Whether the last answer came from the server, or nobody is signed in. Without it, "free" can also mean
   * that the server did not answer in time.
   */
  isConfirmed(): boolean;
  subscribe(listener: () => void): () => void;
  /**
   * Opens the phone's cache, then brings it up to date with the server. Several calls at once share one
   * request, because every part of a screen that needs the access makes one.
   */
  refresh(): Promise<void>;
}

/** Creates the store. It does nothing until the first `refresh`, so the server can create it too. */
export function createAccessStore({
  connection,
  billingApi,
  clock,
}: AccessStoreOptions): AccessStore {
  const listeners = new Set<() => void>();
  let opening: Promise<void> | undefined;
  let db: StreetThaiDb | undefined;
  let storageFailed = false;
  let answered = false;
  let checking: AccessCheck | undefined;
  let confirmed = false;
  let shown: EntitlementView | undefined;

  function notify() {
    for (const listener of listeners) listener();
  }

  async function open() {
    try {
      ({ db } = await connection.open({ canWait: true }));
      db.onEntitlementChange(notify);
    } catch {
      storageFailed = true;
    }
    notify();
  }

  billingApi.session.subscribe(() => {
    if (opening === undefined) return;
    answered = false;
    confirmed = false;
    void refresh();
  });

  function refresh(): Promise<void> {
    const token = billingApi.session.read()?.token;
    if (checking !== undefined && checking.token === token) return checking.done;
    const check = { token, done: checkAccess() };
    checking = check;
    void check.done.finally(() => {
      if (checking === check) checking = undefined;
    });
    return check.done;
  }

  async function checkAccess() {
    opening ??= open();
    await opening;
    const token = billingApi.session.read()?.token;
    if (token === undefined) {
      confirmed = true;
    } else if (db !== undefined) {
      await Promise.race([ask(db, token), clock.sleep(ACCESS_ANSWER_TIMEOUT_MS)]);
      if (billingApi.session.read()?.token !== token) return;
    }
    answered = true;
    notify();
  }

  async function ask(from: StreetThaiDb, token: string) {
    const { refreshed } = await refreshEntitlementFromServer(billingApi, from, clock);
    if (billingApi.session.read()?.token !== token) return;
    confirmed = refreshed;
    notify();
  }

  return {
    refresh,
    isConfirmed: () => confirmed,
    read() {
      if (db === undefined) return storageFailed ? freeAccess : undefined;
      const { highWaterAt: _, ...next } = db.readOfflineEntitlement(clock.now());
      if (!next.hasPaidAccess && !answered) return undefined;
      if (shown === undefined || !sameEvaluation(shown, next)) shown = next;
      return shown;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** The Learner's access, checked again when a screen opens and when the app comes back into view. */
export function useAccess(store: AccessStore): EntitlementView | undefined {
  const subscribe = useCallback((onChange: () => void) => store.subscribe(onChange), [store]);
  const read = useCallback(() => store.read(), [store]);

  useEffect(() => {
    const refreshInView = () => {
      if (document.visibilityState === "visible") void store.refresh();
    };
    refreshInView();
    document.addEventListener("visibilitychange", refreshInView);
    return () => document.removeEventListener("visibilitychange", refreshInView);
  }, [store]);

  return useSyncExternalStore(subscribe, read, unknownAccess);
}

const freeAccess: EntitlementView = {
  status: "free",
  hasPaidAccess: false,
  inOfflineAllowance: false,
  expiresAt: null,
  offlineAllowanceEndsAt: null,
  passEndedAt: null,
  pass: null,
  freeDays: null,
};

function unknownAccess(): undefined {
  return undefined;
}

interface AccessCheck {
  /** Whose access is asked for, or `undefined` for nobody. */
  readonly token: string | undefined;
  readonly done: Promise<void>;
}
