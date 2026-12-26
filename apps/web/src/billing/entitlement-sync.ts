import type { StreetThaiDb } from "@streetthai/db";
import type {
  EntitlementSnapshot,
  EntitlementSnapshotInput,
  OfflineEntitlementCache,
  PaidEntitlementStatus,
} from "@streetthai/entitlements/client";
import * as z from "zod/mini";
import { BillingApiError, toError, type BillingApiClient } from "./api-client.ts";
import type { Clock } from "./clock.ts";

/** Default client polling window (~15s) after `checkout.completed` (ADR-0012). */
export const DEFAULT_ACTIVATION_TIMEOUT_MS = 15_000;

/** Default interval between `GET /api/v1/learner/entitlement` polls after checkout. */
export const DEFAULT_ACTIVATION_POLL_INTERVAL_MS = 1_500;

/** Expected post-checkout Entitlement transition to wait for. */
export interface EntitlementActivationTarget {
  readonly expectedStatus: PaidEntitlementStatus;
  readonly previousExpiresAt: Date | null;
}

/** Callback invoked when `/api/v1/learner/entitlement` fails Zod schema validation. */
export type EntitlementSchemaErrorHandler = (error: z.core.$ZodError) => void;

/** Optional settings for `refreshEntitlementFromServer`. */
export interface RefreshEntitlementOptions {
  readonly onSchemaError?: EntitlementSchemaErrorHandler;
}

/** What `pollEntitlementActivation` needs to wait for a payment to reach the server. */
export interface PollEntitlementActivationOptions {
  readonly billingApi: BillingApiClient;
  readonly db: StreetThaiDb;
  readonly clock: Clock;
  readonly target: EntitlementActivationTarget;
  readonly timeoutMs?: number;
  readonly pollIntervalMs?: number;
  readonly signal?: AbortSignal;
  readonly onSchemaError?: EntitlementSchemaErrorHandler;
}

/** Result of waiting for server webhook activation after `checkout.completed`. */
export type PollEntitlementActivationResult =
  | {
      readonly kind: "activated";
      readonly snapshot: EntitlementSnapshot;
      readonly cache: OfflineEntitlementCache;
    }
  | { readonly kind: "timed_out" }
  | { readonly kind: "aborted" };

/** Result of a best-effort online entitlement refresh into RxDB. */
export type EntitlementRefreshResult =
  | {
      readonly refreshed: true;
      readonly snapshot: EntitlementSnapshot;
      readonly cache: OfflineEntitlementCache;
    }
  | { readonly refreshed: false; readonly error: Error };

/**
 * Polls `GET /api/v1/learner/entitlement` for up to ~15s after `checkout.completed`, reconciling
 * into RxDB as soon as server truth confirms the new or extended Entitlement.
 */
export async function pollEntitlementActivation({
  billingApi,
  db,
  clock,
  target,
  timeoutMs = DEFAULT_ACTIVATION_TIMEOUT_MS,
  pollIntervalMs = DEFAULT_ACTIVATION_POLL_INTERVAL_MS,
  signal,
  onSchemaError = defaultReportSchemaError,
}: PollEntitlementActivationOptions): Promise<PollEntitlementActivationResult> {
  const startedAtMs = clock.now().getTime();

  for (;;) {
    if (signal?.aborted) return { kind: "aborted" };
    const answer = await refreshEntitlementFromServer(billingApi, db, clock, { onSchemaError });
    if (signal?.aborted) return { kind: "aborted" };
    if (answer.refreshed && isActivated(answer.snapshot, target)) {
      return { kind: "activated", snapshot: answer.snapshot, cache: answer.cache };
    }

    const elapsedMs = clock.now().getTime() - startedAtMs;
    if (elapsedMs >= timeoutMs) {
      return { kind: "timed_out" };
    }
    const remainingMs = timeoutMs - elapsedMs;
    await clock.sleep(Math.min(pollIntervalMs, remainingMs));
  }
}

/**
 * Asks the server for the signed-in Learner's Entitlement and stores the answer on the phone. Returns
 * `refreshed: false` with the reason when signed out or offline. An answer that arrives after the
 * Learner signed out or changed accounts is dropped, and one that a newer answer has overtaken is
 * asked for again, so a slow request never undoes a purchase or a sign-out.
 */
export async function refreshEntitlementFromServer(
  billingApi: BillingApiClient,
  db: StreetThaiDb,
  clock: Clock,
  options: RefreshEntitlementOptions = {},
): Promise<EntitlementRefreshResult> {
  const token = billingApi.session.read()?.token;
  if (token === undefined) return signedOut();
  const onSchemaError = options.onSchemaError ?? defaultReportSchemaError;
  const order = (lastAsked.get(db) ?? 0) + 1;
  lastAsked.set(db, order);
  try {
    const snapshot = await billingApi.getLearnerEntitlement();
    if (billingApi.session.read()?.token !== token) return signedOut();
    if (order < (lastStored.get(db) ?? 0)) {
      return await refreshEntitlementFromServer(billingApi, db, clock, options);
    }
    lastStored.set(db, order);
    const cache = await db.reconcileEntitlement(toSnapshotInput(snapshot), clock.now());
    return { refreshed: true, snapshot, cache };
  } catch (error) {
    if (error instanceof z.core.$ZodError) {
      onSchemaError(error);
    }
    return { refreshed: false, error: toError(error) };
  }
}

/** Converts a wire `EntitlementSnapshot` into `EntitlementSnapshotInput`. */
export function toSnapshotInput(snapshot: EntitlementSnapshot): EntitlementSnapshotInput {
  return {
    status: snapshot.status,
    expiresAt: snapshot.expiresAt === null ? null : new Date(snapshot.expiresAt),
    passEndedAt: snapshot.passEndedAt === null ? null : new Date(snapshot.passEndedAt),
    checkedAt: new Date(snapshot.checkedAt),
  };
}

const lastAsked = new WeakMap<StreetThaiDb, number>();
const lastStored = new WeakMap<StreetThaiDb, number>();

function signedOut(): EntitlementRefreshResult {
  return { refreshed: false, error: new BillingApiError("unauthorized", 401, "Signed out.") };
}

function defaultReportSchemaError(error: z.core.$ZodError): void {
  console.error("Entitlement response schema mismatch", error.issues);
}

function isActivated(snapshot: EntitlementSnapshot, target: EntitlementActivationTarget): boolean {
  if (snapshot.status !== target.expectedStatus || snapshot.expiresAt === null) {
    return false;
  }
  const nextExpiryMs = new Date(snapshot.expiresAt).getTime();
  if (target.previousExpiresAt === null) {
    return true;
  }
  return nextExpiryMs > target.previousExpiresAt.getTime();
}
