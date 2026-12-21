CREATE TABLE "learner_entitlements" (
	"learner_id" text PRIMARY KEY NOT NULL,
	"status" text NOT NULL,
	"expires_at" timestamp with time zone,
	"subscription_active" boolean DEFAULT false NOT NULL,
	"paddle_customer_id" text,
	"paddle_subscription_id" text,
	"last_event_occurred_at" timestamp with time zone,
	"art16m_consented_at" timestamp with time zone,
	"legal_text_date" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "paddle_webhook_events" (
	"event_id" text PRIMARY KEY NOT NULL,
	"event_type" text NOT NULL,
	"transaction_id" text,
	"subscription_id" text,
	"learner_id" text,
	"occurred_at" timestamp with time zone NOT NULL,
	"art16m_consented_at" timestamp with time zone,
	"legal_text_date" text,
	"outcome" text NOT NULL,
	"processed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "learner_entitlements_paddle_subscription_id_idx" ON "learner_entitlements" USING btree ("paddle_subscription_id");--> statement-breakpoint
CREATE INDEX "paddle_webhook_events_learner_id_idx" ON "paddle_webhook_events" USING btree ("learner_id");--> statement-breakpoint
CREATE INDEX "paddle_webhook_events_transaction_id_idx" ON "paddle_webhook_events" USING btree ("transaction_id");--> statement-breakpoint
CREATE UNIQUE INDEX "paddle_webhook_events_pass_grant_txn_unique" ON "paddle_webhook_events" USING btree ("transaction_id") WHERE "paddle_webhook_events"."event_type" = 'transaction.completed' AND "paddle_webhook_events"."outcome" = 'applied' AND "paddle_webhook_events"."transaction_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "paddle_webhook_events_pass_refund_txn_unique" ON "paddle_webhook_events" USING btree ("transaction_id") WHERE "paddle_webhook_events"."event_type" IN ('adjustment.created', 'adjustment.updated') AND "paddle_webhook_events"."outcome" = 'applied' AND "paddle_webhook_events"."transaction_id" IS NOT NULL;