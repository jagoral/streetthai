import { and, eq, inArray, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { learnerEntitlements, paddleWebhookEvents } from "../schema.ts";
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
}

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
 * delivery inside one transaction with `event_id`, `transaction_id`, and `occurred_at` watermark
 * enforcement.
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
      if (row === undefined) return null;
      return {
        status: entitlementStatusSchema.parse(row.status),
        expiresAt: row.expiresAt,
        subscriptionActive: row.subscriptionActive,
        paddleCustomerId: row.paddleCustomerId,
        paddleSubscriptionId: row.paddleSubscriptionId,
        lastEventOccurredAt: row.lastEventOccurredAt,
        art16mConsentedAt: row.art16mConsentedAt,
        legalTextDate: row.legalTextDate,
      };
    },

    async ingestPaddleWebhook(
      event: ParsedPaddleWebhook,
      now: Date,
    ): Promise<WebhookIngestionResult> {
      return db.transaction(async (tx) => {
        const [existingEvent] = await tx
          .select({ eventId: paddleWebhookEvents.eventId })
          .from(paddleWebhookEvents)
          .where(eq(paddleWebhookEvents.eventId, event.eventId))
          .limit(1);
        if (existingEvent !== undefined) {
          return duplicateResult("duplicate_event_id");
        }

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

        if (event.kind === "thailand_pass.activated") {
          const [existingGrant] = await tx
            .select({ eventId: paddleWebhookEvents.eventId })
            .from(paddleWebhookEvents)
            .where(
              and(
                eq(paddleWebhookEvents.transactionId, event.transactionId),
                eq(paddleWebhookEvents.eventType, "transaction.completed"),
                eq(paddleWebhookEvents.outcome, "applied"),
              ),
            )
            .limit(1);
          if (existingGrant !== undefined) {
            const inserted = await insertWebhookEvent(
              tx,
              event,
              learnerId,
              "duplicate_transaction",
              now,
            );
            return duplicateResult(inserted ? "duplicate_transaction_id" : "duplicate_event_id");
          }
        }

        if (event.kind === "thailand_pass.refunded") {
          const [existingRefund] = await tx
            .select({ eventId: paddleWebhookEvents.eventId })
            .from(paddleWebhookEvents)
            .where(
              and(
                eq(paddleWebhookEvents.transactionId, event.transactionId),
                inArray(paddleWebhookEvents.eventType, [
                  "adjustment.created",
                  "adjustment.updated",
                ]),
                eq(paddleWebhookEvents.outcome, "applied"),
              ),
            )
            .limit(1);
          if (existingRefund !== undefined) {
            const inserted = await insertWebhookEvent(
              tx,
              event,
              learnerId,
              "duplicate_transaction",
              now,
            );
            return duplicateResult(
              inserted ? "duplicate_refund_transaction_id" : "duplicate_event_id",
            );
          }
        }

        const [currentRow] = await tx
          .select()
          .from(learnerEntitlements)
          .where(eq(learnerEntitlements.learnerId, learnerId))
          .for("update")
          .limit(1);

        if (
          currentRow?.lastEventOccurredAt !== null &&
          currentRow?.lastEventOccurredAt !== undefined &&
          event.occurredAt.getTime() < currentRow.lastEventOccurredAt.getTime()
        ) {
          const inserted = await insertWebhookEvent(tx, event, learnerId, "stale", now);
          if (!inserted) return duplicateResult("duplicate_event_id");
          return ignoredResult("stale_webhook", null, false);
        }

        const currentState: EntitlementState =
          currentRow === undefined
            ? INITIAL_ENTITLEMENT_STATE
            : {
                status: entitlementStatusSchema.parse(currentRow.status),
                expiresAt: currentRow.expiresAt,
                subscriptionActive: currentRow.subscriptionActive,
              };

        const previousEffective = resolveEffectiveEntitlement(currentState, now);
        const transition = reduceEntitlement(currentState, toTransitionEvent(event), now);
        const nextEffective = resolveEffectiveEntitlement(transition.state, now);

        const inserted = await insertWebhookEvent(tx, event, learnerId, "applied", now);
        if (!inserted) return duplicateResult("duplicate_event_id");

        const nextCustomerId = event.customerId ?? currentRow?.paddleCustomerId ?? null;
        const nextSubscriptionId = event.subscriptionId ?? currentRow?.paddleSubscriptionId ?? null;
        const nextArt16mConsentedAt =
          event.customData.art16mConsentedAt ?? currentRow?.art16mConsentedAt ?? null;
        const nextLegalTextDate =
          event.customData.legalTextDate ?? currentRow?.legalTextDate ?? null;

        await tx
          .insert(learnerEntitlements)
          .values({
            learnerId,
            status: transition.state.status,
            expiresAt: transition.state.expiresAt,
            subscriptionActive: transition.state.subscriptionActive,
            paddleCustomerId: nextCustomerId,
            paddleSubscriptionId: nextSubscriptionId,
            lastEventOccurredAt: event.occurredAt,
            art16mConsentedAt: nextArt16mConsentedAt,
            legalTextDate: nextLegalTextDate,
            createdAt: now,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: learnerEntitlements.learnerId,
            set: {
              status: transition.state.status,
              expiresAt: transition.state.expiresAt,
              subscriptionActive: transition.state.subscriptionActive,
              paddleCustomerId: nextCustomerId,
              paddleSubscriptionId: nextSubscriptionId,
              lastEventOccurredAt: event.occurredAt,
              art16mConsentedAt: nextArt16mConsentedAt,
              legalTextDate: nextLegalTextDate,
              updatedAt: now,
            },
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
            transition.state,
            nextEffective,
          ),
          concurrentAnomaly: transition.concurrentAnomaly,
          hasArt16mConsent: event.customData.art16mConsentedAt !== null,
        };
      });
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
      if (
        existing?.lastEventOccurredAt !== null &&
        existing?.lastEventOccurredAt !== undefined &&
        event.occurredAt.getTime() < existing.lastEventOccurredAt.getTime()
      ) {
        eventsById.set(event.eventId, toMemoryRecord(event, learnerId, "stale", now));
        return ignoredResult("stale_webhook", null, false);
      }

      const currentState: EntitlementState =
        existing === undefined
          ? INITIAL_ENTITLEMENT_STATE
          : {
              status: existing.status,
              expiresAt: existing.expiresAt,
              subscriptionActive: existing.subscriptionActive,
            };

      const previousEffective = resolveEffectiveEntitlement(currentState, now);
      const transition = reduceEntitlement(currentState, toTransitionEvent(event), now);
      const nextEffective = resolveEffectiveEntitlement(transition.state, now);

      eventsById.set(event.eventId, toMemoryRecord(event, learnerId, "applied", now));
      if (event.kind === "thailand_pass.activated") {
        appliedPassGrantByTxn.set(event.transactionId, learnerId);
      } else if (event.kind === "thailand_pass.refunded") {
        appliedPassRefundTxns.add(event.transactionId);
      }

      entitlements.set(learnerId, {
        status: transition.state.status,
        expiresAt: transition.state.expiresAt,
        subscriptionActive: transition.state.subscriptionActive,
        paddleCustomerId: event.customerId ?? existing?.paddleCustomerId ?? null,
        paddleSubscriptionId: event.subscriptionId ?? existing?.paddleSubscriptionId ?? null,
        lastEventOccurredAt: event.occurredAt,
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
          transition.state,
          nextEffective,
        ),
        concurrentAnomaly: transition.concurrentAnomaly,
        hasArt16mConsent: event.customData.art16mConsentedAt !== null,
      };
    },
  };
}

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

function isIgnoredAnomaly(reason: PaddleWebhookIgnoreReason): boolean {
  return reason === "irrelevant_event" || reason === "missing_billing_period";
}

function toTransitionEvent(event: ActionablePaddleWebhook): EntitlementTransitionEvent {
  switch (event.kind) {
    case "thailand_pass.activated":
      return { type: "thailand_pass.activated" };
    case "thailand_pass.refunded":
      return { type: "thailand_pass.refunded" };
    case "subscription.activated":
      return { type: "subscription.activated", periodEndsAt: event.periodEndsAt };
    case "subscription.renewed":
      return { type: "subscription.renewed", periodEndsAt: event.periodEndsAt };
    case "subscription.canceled":
      return { type: "subscription.canceled" };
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
  if (event.kind === "subscription.renewed" || event.kind === "subscription.canceled") {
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
  if (event.kind === "subscription.renewed" || event.kind === "subscription.canceled") {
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
    .onConflictDoNothing({ target: paddleWebhookEvents.eventId })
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
