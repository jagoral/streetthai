import { and, eq, inArray, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { learnerEntitlements, paddleWebhookEvents } from "../schema.ts";
import {
  isRunning,
  paddleSubscriptionStatuses,
  rowAfterMessage,
  type PaddleSubscriptionStatus,
} from "./monthly-pass.ts";
import type { PaddleWebhookIgnoreReason, ParsedPaddleWebhook } from "./parse/paddle-webhook.ts";
import {
  entitlementStatusSchema,
  INITIAL_ENTITLEMENT_STATE,
  reduceEntitlement,
  resolveEffectiveEntitlement,
  type EffectiveEntitlement,
  type EntitlementState,
  type EntitlementStatus,
  type EntitlementTransitionEvent,
} from "./state-machine.ts";

/** The row that a transaction has just made is not there. */
export class MissingRowError extends Error {
  constructor(learnerId: string) {
    super(`No Entitlement row for ${learnerId}`);
    this.name = "MissingRowError";
  }
}

export type PaddleWebhookOutcome =
  | "applied"
  | "ignored"
  | "stale"
  | "duplicate_transaction"
  | "unknown_learner";

export type WebhookDuplicateReason =
  | "duplicate_event_id"
  | "duplicate_transaction_id"
  | "duplicate_refund_transaction_id";

/**
 * Persisted Entitlement state for one Learner.
 */
export interface StoredEntitlement {
  status: EntitlementStatus;
  expiresAt: Date | null;
  subscriptionActive: boolean;
  paddleCustomerId: string | null;
  paddleSubscriptionId: string | null;
  lastEventOccurredAt: Date | null;
  art16mConsentedAt: Date | null;
  legalTextDate: string | null;
  /** What Paddle last said about the subscription, or `null` without one. */
  paddleStatus: PaddleSubscriptionStatus | null;
  /** When the Learner cancelled. It stays until they turn the Pass on again. */
  cancelAskedAt: Date | null;
  /** When the email before the first payment went out. */
  remindedAt: Date | null;
  /** The Learner's time zone at the checkout, for the hours in our emails. */
  timeZone: string | null;
}

/** What our database knows about an account at one moment. */
export interface AccountSight {
  readonly learnerId: string;
  readonly row: StoredEntitlement | null;
  readonly isAccountThere: boolean;
}

/** Returns the row as it should become, or `null` to leave it alone. */
export type RowChange = (row: StoredEntitlement) => StoredEntitlement | null;

/**
 * Outcome returned by `EntitlementStore.ingestPaddleWebhook` for wide-event instrumentation.
 */
export type WebhookIngestionResult =
  | {
      readonly result: "applied";
      readonly learnerId: string;
      readonly previousEntitlement: EntitlementStatus;
      readonly newEntitlement: EntitlementStatus;
      readonly previousExpiresAt: Date | null;
      readonly newExpiresAt: Date | null;
      readonly entitlementChanged: boolean;
      readonly concurrentAnomaly: boolean;
      readonly hasArt16mConsent: boolean;
      /** The subscription that became the one of this account with this message. */
      readonly startedSubscriptionId: string | null;
    }
  | {
      readonly result: "duplicate";
      readonly duplicateReason: WebhookDuplicateReason;
      readonly entitlementChanged: false;
    }
  | {
      readonly result: "ignored";
      readonly ignoreReason: PaddleWebhookIgnoreReason | "stale_webhook" | null;
      readonly rejectionReason: "unknown_learner" | null;
      readonly webhookAnomaly: boolean;
      readonly entitlementChanged: false;
    };

/**
 * Persistence seam for Entitlements: `drizzleEntitlementStore(db)` in production,
 * `memoryEntitlementStore()` in tests.
 */
export interface EntitlementStore {
  getByLearnerId(learnerId: string): Promise<StoredEntitlement | null>;
  ingestPaddleWebhook(event: ParsedPaddleWebhook, now: Date): Promise<WebhookIngestionResult>;
  /** Makes the row of an account that is there, so that a later deletion can be told from an unknown account. */
  openRow(learnerId: string, timeZone: string, now: Date): Promise<StoredEntitlement | null>;
  /** Changes one row while nobody else can. Answers the row as it is afterwards, or `null` without one. */
  changeRow(learnerId: string, change: RowChange, now: Date): Promise<StoredEntitlement | null>;
  /** The rows and the accounts of these Learners, read at one moment. */
  lookAt(learnerIds: readonly string[]): Promise<readonly AccountSight[]>;
  /** The Learners whose subscription still runs, as far as our rows know. */
  listSubscribed(): Promise<readonly string[]>;
}

/**
 * Minimal Drizzle Postgres database contract accepted by `drizzleEntitlementStore`.
 */
export type EntitlementDrizzleDb = PgDatabase<PgQueryResultHKT>;

/**
 * Options for `drizzleEntitlementStore`.
 */
export interface DrizzleEntitlementStoreOptions {
  learnerExists?: (tx: EntitlementDrizzleDb, learnerId: string) => Promise<boolean>;
}

/**
 * Options for `memoryEntitlementStore`.
 */
export interface MemoryEntitlementStoreOptions {
  knownLearnerIds?: ReadonlySet<string>;
  learnerExists?: (learnerId: string) => boolean | Promise<boolean>;
}

/**
 * Stores Entitlements and Paddle webhook idempotency records in Postgres, running each webhook
 * delivery inside one transaction with constraint-enforced `event_id` and `transaction_id`
 * deduplication and a monotonic `occurred_at` watermark for Subscription events.
 */
export function drizzleEntitlementStore(
  db: EntitlementDrizzleDb,
  options: DrizzleEntitlementStoreOptions = {},
): EntitlementStore {
  const checkLearnerExists = options.learnerExists ?? defaultDrizzleLearnerExists;

  return {
    async getByLearnerId(learnerId: string): Promise<StoredEntitlement | null> {
      const [row] = await db
        .select()
        .from(learnerEntitlements)
        .where(eq(learnerEntitlements.learnerId, learnerId))
        .limit(1);
      return row === undefined ? null : fromDrizzleRow(row);
    },

    async ingestPaddleWebhook(
      event: ParsedPaddleWebhook,
      now: Date,
    ): Promise<WebhookIngestionResult> {
      return db.transaction(async (tx) => {
        if (event.kind === "ignored") {
          const inserted = await insertWebhookEvent(tx, event, null, "ignored", now);
          if (!inserted) return duplicateResult("duplicate_event_id");
          return ignoredResult(event.ignoreReason, null, isIgnoredAnomaly(event.ignoreReason));
        }

        const learnerId = await resolveDrizzleLearnerId(tx, event);
        if (learnerId === null || !(await checkLearnerExists(tx, learnerId))) {
          const inserted = await insertWebhookEvent(tx, event, learnerId, "unknown_learner", now);
          if (!inserted) return duplicateResult("duplicate_event_id");
          return ignoredResult(null, "unknown_learner", true);
        }

        await tx
          .insert(learnerEntitlements)
          .values({
            learnerId,
            status: INITIAL_ENTITLEMENT_STATE.status,
            expiresAt: INITIAL_ENTITLEMENT_STATE.expiresAt,
            subscriptionActive: INITIAL_ENTITLEMENT_STATE.subscriptionActive,
            paddleCustomerId: null,
            paddleSubscriptionId: null,
            lastEventOccurredAt: null,
            art16mConsentedAt: null,
            legalTextDate: null,
            createdAt: now,
            updatedAt: now,
          })
          .onConflictDoNothing({ target: learnerEntitlements.learnerId });

        const [currentRow] = await tx
          .select()
          .from(learnerEntitlements)
          .where(eq(learnerEntitlements.learnerId, learnerId))
          .for("update")
          .limit(1);

        if (currentRow === undefined) throw new MissingRowError(learnerId);
        const current = fromDrizzleRow(currentRow);
        if (event.kind === "subscription.changed") {
          const next = rowAfterMessage(current, event.subscription);
          const outcome = next === null ? "stale" : "applied";
          const inserted = await insertWebhookEvent(tx, event, learnerId, outcome, now);
          if (!inserted) return duplicateResult("duplicate_event_id");
          if (next === null) return ignoredResult("stale_webhook", null, false);
          const agreed = withAgreement(next, event);
          await tx
            .update(learnerEntitlements)
            .set({ ...agreed, updatedAt: now })
            .where(eq(learnerEntitlements.learnerId, learnerId));
          return subscriptionResult(learnerId, current, agreed, event, now);
        }

        const inserted = await insertWebhookEvent(tx, event, learnerId, "applied", now);
        if (!inserted) {
          if (event.kind === "thailand_pass.activated") {
            const recordedDuplicateTxn = await insertWebhookEvent(
              tx,
              event,
              learnerId,
              "duplicate_transaction",
              now,
            );
            return duplicateResult(
              recordedDuplicateTxn ? "duplicate_transaction_id" : "duplicate_event_id",
            );
          }
          if (event.kind === "thailand_pass.refunded") {
            const recordedDuplicateTxn = await insertWebhookEvent(
              tx,
              event,
              learnerId,
              "duplicate_transaction",
              now,
            );
            return duplicateResult(
              recordedDuplicateTxn ? "duplicate_refund_transaction_id" : "duplicate_event_id",
            );
          }
          return duplicateResult("duplicate_event_id");
        }

        const currentState: EntitlementState = current;
        const previousEffective = resolveEffectiveEntitlement(currentState, now);
        const isBesideSubscription = isRunning(current.paddleStatus);
        const nextState = isBesideSubscription
          ? currentState
          : reduceEntitlement(currentState, toTransitionEvent(event), now);
        const nextEffective = resolveEffectiveEntitlement(nextState, now);

        const nextCustomerId = event.customerId ?? currentRow.paddleCustomerId ?? null;
        const nextSubscriptionId = event.subscriptionId ?? currentRow.paddleSubscriptionId ?? null;
        const nextLastEventOccurredAt = maxDate(currentRow.lastEventOccurredAt, event.occurredAt);
        const nextArt16mConsentedAt =
          event.customData.art16mConsentedAt ?? currentRow.art16mConsentedAt ?? null;
        const nextLegalTextDate =
          event.customData.legalTextDate ?? currentRow.legalTextDate ?? null;

        await tx
          .update(learnerEntitlements)
          .set({
            status: nextState.status,
            expiresAt: nextState.expiresAt,
            subscriptionActive: nextState.subscriptionActive,
            paddleCustomerId: nextCustomerId,
            paddleSubscriptionId: nextSubscriptionId,
            lastEventOccurredAt: nextLastEventOccurredAt,
            art16mConsentedAt: nextArt16mConsentedAt,
            legalTextDate: nextLegalTextDate,
            updatedAt: now,
          })
          .where(eq(learnerEntitlements.learnerId, learnerId));

        return {
          result: "applied",
          learnerId,
          previousEntitlement: previousEffective.status,
          newEntitlement: nextEffective.status,
          previousExpiresAt: previousEffective.expiresAt,
          newExpiresAt: nextEffective.expiresAt,
          entitlementChanged: didEntitlementChange(
            currentState,
            previousEffective,
            nextState,
            nextEffective,
          ),
          concurrentAnomaly: isBesideSubscription,
          hasArt16mConsent: event.customData.art16mConsentedAt !== null,
          startedSubscriptionId: null,
        };
      });
    },

    async openRow(learnerId, timeZone, now) {
      return db.transaction(async (tx) => {
        if (!(await checkLearnerExists(tx, learnerId))) return null;
        const [row] = await tx
          .insert(learnerEntitlements)
          .values({ learnerId, status: "free", timeZone, createdAt: now, updatedAt: now })
          .onConflictDoUpdate({
            target: learnerEntitlements.learnerId,
            set: { timeZone, updatedAt: now },
          })
          .returning();
        return row === undefined ? null : fromDrizzleRow(row);
      });
    },

    async changeRow(learnerId, change, now) {
      return db.transaction(async (tx) => {
        const [row] = await tx
          .select()
          .from(learnerEntitlements)
          .where(eq(learnerEntitlements.learnerId, learnerId))
          .for("update")
          .limit(1);
        if (row === undefined) return null;
        const current = fromDrizzleRow(row);
        const next = change(current);
        if (next === null) return current;
        await tx
          .update(learnerEntitlements)
          .set({ ...next, updatedAt: now })
          .where(eq(learnerEntitlements.learnerId, learnerId));
        return next;
      });
    },

    async lookAt(learnerIds) {
      if (learnerIds.length === 0) return [];
      return db.transaction(async (tx) => {
        const rows = await tx
          .select()
          .from(learnerEntitlements)
          .where(inArray(learnerEntitlements.learnerId, [...learnerIds]));
        const sights: AccountSight[] = [];
        for (const learnerId of learnerIds) {
          const row = rows.find((found) => found.learnerId === learnerId);
          sights.push({
            learnerId,
            row: row === undefined ? null : fromDrizzleRow(row),
            isAccountThere: await checkLearnerExists(tx, learnerId),
          });
        }
        return sights;
      });
    },

    async listSubscribed() {
      const rows = await db
        .select({ learnerId: learnerEntitlements.learnerId })
        .from(learnerEntitlements)
        .where(eq(learnerEntitlements.subscriptionActive, true));
      return rows.map(({ learnerId }) => learnerId);
    },
  };
}

/**
 * In-memory Entitlement store implementing the same idempotency, transaction deduplication,
 * and `occurred_at` watermark rules as `drizzleEntitlementStore` for deterministic tests.
 */
export function memoryEntitlementStore(
  options: MemoryEntitlementStoreOptions = {},
): EntitlementStore {
  const entitlements = new Map<string, StoredEntitlement>();
  const eventsById = new Map<string, MemoryWebhookRecord>();
  const appliedPassGrantByTxn = new Map<string, string>();
  const appliedPassRefundTxns = new Set<string>();

  const checkLearnerExists = async (learnerId: string): Promise<boolean> => {
    if (options.learnerExists !== undefined) return options.learnerExists(learnerId);
    if (options.knownLearnerIds !== undefined) return options.knownLearnerIds.has(learnerId);
    return true;
  };

  return {
    async getByLearnerId(learnerId: string): Promise<StoredEntitlement | null> {
      return entitlements.get(learnerId) ?? null;
    },

    async ingestPaddleWebhook(
      event: ParsedPaddleWebhook,
      now: Date,
    ): Promise<WebhookIngestionResult> {
      if (eventsById.has(event.eventId)) {
        return duplicateResult("duplicate_event_id");
      }

      if (event.kind === "ignored") {
        eventsById.set(event.eventId, toMemoryRecord(event, null, "ignored", now));
        return ignoredResult(event.ignoreReason, null, isIgnoredAnomaly(event.ignoreReason));
      }

      const learnerId = resolveMemoryLearnerId(event, appliedPassGrantByTxn, entitlements);
      if (learnerId === null || !(await checkLearnerExists(learnerId))) {
        eventsById.set(event.eventId, toMemoryRecord(event, learnerId, "unknown_learner", now));
        return ignoredResult(null, "unknown_learner", true);
      }

      if (event.kind === "thailand_pass.activated") {
        if (appliedPassGrantByTxn.has(event.transactionId)) {
          eventsById.set(
            event.eventId,
            toMemoryRecord(event, learnerId, "duplicate_transaction", now),
          );
          return duplicateResult("duplicate_transaction_id");
        }
      }

      if (event.kind === "thailand_pass.refunded") {
        if (appliedPassRefundTxns.has(event.transactionId)) {
          eventsById.set(
            event.eventId,
            toMemoryRecord(event, learnerId, "duplicate_transaction", now),
          );
          return duplicateResult("duplicate_refund_transaction_id");
        }
      }

      const existing = entitlements.get(learnerId);
      if (event.kind === "subscription.changed") {
        const current = existing ?? emptyRow;
        const next = rowAfterMessage(current, event.subscription);
        const outcome = next === null ? "stale" : "applied";
        eventsById.set(event.eventId, toMemoryRecord(event, learnerId, outcome, now));
        if (next === null) return ignoredResult("stale_webhook", null, false);
        const agreed = withAgreement(next, event);
        entitlements.set(learnerId, agreed);
        return subscriptionResult(learnerId, current, agreed, event, now);
      }

      const current = existing ?? emptyRow;
      const currentState: EntitlementState = current;
      const previousEffective = resolveEffectiveEntitlement(currentState, now);
      const isBesideSubscription = isRunning(current.paddleStatus);
      const nextState = isBesideSubscription
        ? currentState
        : reduceEntitlement(currentState, toTransitionEvent(event), now);
      const nextEffective = resolveEffectiveEntitlement(nextState, now);

      eventsById.set(event.eventId, toMemoryRecord(event, learnerId, "applied", now));
      if (event.kind === "thailand_pass.activated") {
        appliedPassGrantByTxn.set(event.transactionId, learnerId);
      } else if (event.kind === "thailand_pass.refunded") {
        appliedPassRefundTxns.add(event.transactionId);
      }

      entitlements.set(learnerId, {
        ...(existing ?? emptyRow),
        status: nextState.status,
        expiresAt: nextState.expiresAt,
        subscriptionActive: nextState.subscriptionActive,
        paddleCustomerId: event.customerId ?? existing?.paddleCustomerId ?? null,
        paddleSubscriptionId: event.subscriptionId ?? existing?.paddleSubscriptionId ?? null,
        lastEventOccurredAt: maxDate(existing?.lastEventOccurredAt, event.occurredAt),
        art16mConsentedAt:
          event.customData.art16mConsentedAt ?? existing?.art16mConsentedAt ?? null,
        legalTextDate: event.customData.legalTextDate ?? existing?.legalTextDate ?? null,
      });

      return {
        result: "applied",
        learnerId,
        previousEntitlement: previousEffective.status,
        newEntitlement: nextEffective.status,
        previousExpiresAt: previousEffective.expiresAt,
        newExpiresAt: nextEffective.expiresAt,
        entitlementChanged: didEntitlementChange(
          currentState,
          previousEffective,
          nextState,
          nextEffective,
        ),
        concurrentAnomaly: isBesideSubscription,
        hasArt16mConsent: event.customData.art16mConsentedAt !== null,
        startedSubscriptionId: null,
      };
    },

    async openRow(learnerId, timeZone) {
      if (!(await checkLearnerExists(learnerId))) return null;
      const row = { ...(entitlements.get(learnerId) ?? emptyRow), timeZone };
      entitlements.set(learnerId, row);
      return row;
    },

    async changeRow(learnerId, change) {
      const row = entitlements.get(learnerId);
      if (row === undefined) return null;
      const next = change(row) ?? row;
      entitlements.set(learnerId, next);
      return next;
    },

    async lookAt(learnerIds) {
      return Promise.all(
        learnerIds.map(async (learnerId) => ({
          learnerId,
          row: entitlements.get(learnerId) ?? null,
          isAccountThere: await checkLearnerExists(learnerId),
        })),
      );
    },

    async listSubscribed() {
      return [...entitlements]
        .filter(([, { subscriptionActive }]) => subscriptionActive)
        .map(([learnerId]) => learnerId);
    },
  };
}

const emptyRow: StoredEntitlement = {
  ...INITIAL_ENTITLEMENT_STATE,
  paddleCustomerId: null,
  paddleSubscriptionId: null,
  lastEventOccurredAt: null,
  art16mConsentedAt: null,
  legalTextDate: null,
  paddleStatus: null,
  cancelAskedAt: null,
  remindedAt: null,
  timeZone: null,
};

interface MemoryWebhookRecord {
  eventId: string;
  eventType: string;
  transactionId: string | null;
  subscriptionId: string | null;
  learnerId: string | null;
  occurredAt: Date;
  art16mConsentedAt: Date | null;
  legalTextDate: string | null;
  outcome: PaddleWebhookOutcome;
  processedAt: Date;
}

type PassWebhook = Extract<
  ParsedPaddleWebhook,
  { readonly kind: "thailand_pass.activated" | "thailand_pass.refunded" }
>;

type ActionablePaddleWebhook = Exclude<ParsedPaddleWebhook, { readonly kind: "ignored" }>;

function duplicateResult(duplicateReason: WebhookDuplicateReason): WebhookIngestionResult {
  return { result: "duplicate", duplicateReason, entitlementChanged: false };
}

function ignoredResult(
  ignoreReason: PaddleWebhookIgnoreReason | "stale_webhook" | null,
  rejectionReason: "unknown_learner" | null,
  webhookAnomaly: boolean,
): WebhookIngestionResult {
  return {
    result: "ignored",
    ignoreReason,
    rejectionReason,
    webhookAnomaly,
    entitlementChanged: false,
  };
}

function fromDrizzleRow(row: typeof learnerEntitlements.$inferSelect): StoredEntitlement {
  return {
    status: entitlementStatusSchema.parse(row.status),
    expiresAt: row.expiresAt,
    subscriptionActive: row.subscriptionActive,
    paddleCustomerId: row.paddleCustomerId,
    paddleSubscriptionId: row.paddleSubscriptionId,
    lastEventOccurredAt: row.lastEventOccurredAt,
    art16mConsentedAt: row.art16mConsentedAt,
    legalTextDate: row.legalTextDate,
    paddleStatus: paddleSubscriptionStatuses.find((status) => status === row.paddleStatus) ?? null,
    cancelAskedAt: row.cancelAskedAt,
    remindedAt: row.remindedAt,
    timeZone: row.timeZone,
  };
}

/** Keeps what the Learner agreed to at the checkout, which every message of Paddle repeats. */
function withAgreement(
  row: StoredEntitlement,
  { customData }: ParsedPaddleWebhook,
): StoredEntitlement {
  return {
    ...row,
    art16mConsentedAt: customData.art16mConsentedAt ?? row.art16mConsentedAt,
    legalTextDate: customData.legalTextDate ?? row.legalTextDate,
    timeZone: customData.timeZone ?? row.timeZone,
  };
}

function subscriptionResult(
  learnerId: string,
  before: StoredEntitlement,
  after: StoredEntitlement,
  { customData }: ParsedPaddleWebhook,
  now: Date,
): WebhookIngestionResult {
  const previous = resolveEffectiveEntitlement(before, now);
  const next = resolveEffectiveEntitlement(after, now);
  const isNew = before.paddleSubscriptionId !== after.paddleSubscriptionId;
  return {
    result: "applied",
    learnerId,
    previousEntitlement: previous.status,
    newEntitlement: next.status,
    previousExpiresAt: previous.expiresAt,
    newExpiresAt: next.expiresAt,
    entitlementChanged: didEntitlementChange(before, previous, after, next),
    concurrentAnomaly: false,
    hasArt16mConsent: customData.art16mConsentedAt !== null,
    startedSubscriptionId: isNew ? after.paddleSubscriptionId : null,
  };
}

function maxDate(a: Date | null | undefined, b: Date): Date {
  if (a === null || a === undefined) return b;
  return a.getTime() >= b.getTime() ? a : b;
}

function isIgnoredAnomaly(reason: PaddleWebhookIgnoreReason): boolean {
  return reason === "irrelevant_event";
}

function toTransitionEvent(event: PassWebhook): EntitlementTransitionEvent {
  switch (event.kind) {
    case "thailand_pass.activated":
      return { type: "thailand_pass.activated" };
    case "thailand_pass.refunded":
      return { type: "thailand_pass.refunded" };
  }
}

function didEntitlementChange(
  previousState: EntitlementState,
  previousEffective: EffectiveEntitlement,
  nextState: EntitlementState,
  nextEffective: EffectiveEntitlement,
): boolean {
  return (
    previousEffective.status !== nextEffective.status ||
    previousEffective.expiresAt?.getTime() !== nextEffective.expiresAt?.getTime() ||
    previousState.subscriptionActive !== nextState.subscriptionActive
  );
}

function toMemoryRecord(
  event: ParsedPaddleWebhook,
  learnerId: string | null,
  outcome: PaddleWebhookOutcome,
  now: Date,
): MemoryWebhookRecord {
  return {
    eventId: event.eventId,
    eventType: event.eventType,
    transactionId: event.transactionId,
    subscriptionId: event.subscriptionId,
    learnerId,
    occurredAt: event.occurredAt,
    art16mConsentedAt: event.customData.art16mConsentedAt,
    legalTextDate: event.customData.legalTextDate,
    outcome,
    processedAt: now,
  };
}

function resolveMemoryLearnerId(
  event: ActionablePaddleWebhook,
  appliedPassGrantByTxn: ReadonlyMap<string, string>,
  entitlements: ReadonlyMap<string, StoredEntitlement>,
): string | null {
  if (event.customData.learnerId !== null) return event.customData.learnerId;
  if (event.kind === "thailand_pass.refunded") {
    return appliedPassGrantByTxn.get(event.transactionId) ?? null;
  }
  if (event.kind === "subscription.changed") {
    for (const [learnerId, stored] of entitlements) {
      if (stored.paddleSubscriptionId === event.subscriptionId) return learnerId;
    }
  }
  return null;
}

async function resolveDrizzleLearnerId(
  tx: EntitlementDrizzleDb,
  event: ActionablePaddleWebhook,
): Promise<string | null> {
  if (event.customData.learnerId !== null) return event.customData.learnerId;
  if (event.kind === "thailand_pass.refunded") {
    const [grant] = await tx
      .select({ learnerId: paddleWebhookEvents.learnerId })
      .from(paddleWebhookEvents)
      .where(
        and(
          eq(paddleWebhookEvents.transactionId, event.transactionId),
          eq(paddleWebhookEvents.eventType, "transaction.completed"),
          eq(paddleWebhookEvents.outcome, "applied"),
        ),
      )
      .limit(1);
    return grant?.learnerId ?? null;
  }
  if (event.kind === "subscription.changed") {
    const [row] = await tx
      .select({ learnerId: learnerEntitlements.learnerId })
      .from(learnerEntitlements)
      .where(eq(learnerEntitlements.paddleSubscriptionId, event.subscriptionId))
      .limit(1);
    return row?.learnerId ?? null;
  }
  return null;
}

async function insertWebhookEvent(
  tx: EntitlementDrizzleDb,
  event: ParsedPaddleWebhook,
  learnerId: string | null,
  outcome: PaddleWebhookOutcome,
  now: Date,
): Promise<boolean> {
  const inserted = await tx
    .insert(paddleWebhookEvents)
    .values({
      eventId: event.eventId,
      eventType: event.eventType,
      transactionId: event.transactionId,
      subscriptionId: event.subscriptionId,
      learnerId,
      occurredAt: event.occurredAt,
      art16mConsentedAt: event.customData.art16mConsentedAt,
      legalTextDate: event.customData.legalTextDate,
      outcome,
      processedAt: now,
    })
    .onConflictDoNothing()
    .returning({ eventId: paddleWebhookEvents.eventId });
  return inserted.length > 0;
}

async function defaultDrizzleLearnerExists(
  tx: EntitlementDrizzleDb,
  learnerId: string,
): Promise<boolean> {
  const rows = await tx
    .select({ id: sql<string>`"id"` })
    .from(sql`"user"`)
    .where(sql`"id" = ${learnerId}`)
    .limit(1);
  return rows.length > 0;
}
