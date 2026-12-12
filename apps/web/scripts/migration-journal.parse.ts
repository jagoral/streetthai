import { z } from "zod";

/**
 * Reads the Drizzle migration journal (`drizzle/meta/_journal.json`) and returns how many
 * migrations it lists. Throws a `ZodError` when the journal has no `entries` array.
 */
export function parseMigrationJournalCount(journal: unknown): number {
  return migrationJournalSchema.parse(journal).entries.length;
}

const migrationJournalSchema = z.object({ entries: z.array(z.object({ tag: z.string() })) });
