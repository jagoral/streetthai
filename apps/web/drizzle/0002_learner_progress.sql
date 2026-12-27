CREATE TABLE "learner_progress" (
	"learner_id" text PRIMARY KEY NOT NULL,
	"version" integer NOT NULL,
	"entries" text NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "learner_progress" ADD CONSTRAINT "learner_progress_learner_id_user_id_fk" FOREIGN KEY ("learner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;