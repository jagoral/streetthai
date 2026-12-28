ALTER TABLE "learner_entitlements" ADD COLUMN "paddle_status" text;--> statement-breakpoint
ALTER TABLE "learner_entitlements" ADD COLUMN "cancel_asked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "learner_entitlements" ADD COLUMN "reminded_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "learner_entitlements" ADD COLUMN "time_zone" text;