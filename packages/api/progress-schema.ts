import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { user } from "./auth-schema.ts";

/** What the devices of one Learner know together. It goes with the account. */
export const learnerProgress = pgTable("learner_progress", {
  learnerId: text("learner_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  version: integer("version").notNull(),
  /** JSON that only `@streetthai/progress` reads. As text it comes back exactly as it was written. */
  entries: text("entries").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
});
