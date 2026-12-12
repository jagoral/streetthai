import { parseEnv } from "@streetthai/env";
import { createWideEventLogger } from "@streetthai/logging";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/bun-sql";
import { migrate } from "drizzle-orm/bun-sql/migrator";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseMigrationJournalCount } from "./migration-journal.parse.ts";

const webDir = join(import.meta.dirname, "..");
const migrationsFolder = join(webDir, "drizzle");
const logger = createWideEventLogger({
  now: () => new Date(),
  write: (line) => process.stdout.write(`${line}\n`),
});

const evt = logger.startEvent("boot.database_ready");
let databaseReady = false;
try {
  evt.set({ railwayEnvironment: process.env["RAILWAY_ENVIRONMENT_NAME"] ?? null });
  const env = parseEnv(process.env);
  evt.set({
    databaseHost: new URL(env.DATABASE_URL).hostname,
    journalMigrationCount: parseMigrationJournalCount(
      JSON.parse(readFileSync(join(migrationsFolder, "meta", "_journal.json"), "utf8")),
    ),
  });
  const db = drizzle({ connection: { url: env.DATABASE_URL, max: 1 } });
  try {
    await migrate(db, { migrationsFolder });
    const [applied] = await db.execute<{ count: number }>(
      sql`select count(*)::int as count from drizzle.__drizzle_migrations`,
    );
    evt.set({ appliedMigrationCount: applied?.count ?? 0 });
    databaseReady = true;
  } finally {
    await db.$client.close().catch(() => evt.set({ migrationConnectionCloseError: true }));
  }
} catch (error) {
  evt.setError(error);
} finally {
  evt.emit();
}

if (!databaseReady) process.exit(1);

await import(join(webDir, ".output", "server", "index.mjs"));
