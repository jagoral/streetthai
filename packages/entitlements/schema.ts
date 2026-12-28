import { sql } from "drizzle-orm";
import { boolean, index, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

export const learnerEntitlements = pgTable(
  "learner_entitlements",
  {
    learnerId: text("learner_id").primaryKey(),
    status: text("status").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    subscriptionActive: boolean("subscription_active").default(false).notNull(),
    paddleCustomerId: text("paddle_customer_id"),
    paddleSubscriptionId: text("paddle_subscription_id"),
    lastEventOccurredAt: timestamp("last_event_occurred_at", { withTimezone: true }),
    art16mConsentedAt: timestamp("art16m_consented_at", { withTimezone: true }),
    legalTextDate: text("legal_text_date"),
    paddleStatus: text("paddle_status"),
    cancelAskedAt: timestamp("cancel_asked_at", { withTimezone: true }),
    remindedAt: timestamp("reminded_at", { withTimezone: true }),
    timeZone: text("time_zone"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("learner_entitlements_paddle_subscription_id_idx").on(table.paddleSubscriptionId),
  ],
);

export const paddleWebhookEvents = pgTable(
  "paddle_webhook_events",
  {
    eventId: text("event_id").primaryKey(),
    eventType: text("event_type").notNull(),
    transactionId: text("transaction_id"),
    subscriptionId: text("subscription_id"),
    learnerId: text("learner_id"),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(),
    art16mConsentedAt: timestamp("art16m_consented_at", { withTimezone: true }),
    legalTextDate: text("legal_text_date"),
    outcome: text("outcome").notNull(),
    processedAt: timestamp("processed_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("paddle_webhook_events_learner_id_idx").on(table.learnerId),
    index("paddle_webhook_events_transaction_id_idx").on(table.transactionId),
    uniqueIndex("paddle_webhook_events_pass_grant_txn_unique")
      .on(table.transactionId)
      .where(
        sql`${table.eventType} = 'transaction.completed' AND ${table.outcome} = 'applied' AND ${table.transactionId} IS NOT NULL`,
      ),
    uniqueIndex("paddle_webhook_events_pass_refund_txn_unique")
      .on(table.transactionId)
      .where(
        sql`${table.eventType} IN ('adjustment.created', 'adjustment.updated') AND ${table.outcome} = 'applied' AND ${table.transactionId} IS NOT NULL`,
      ),
  ],
);
