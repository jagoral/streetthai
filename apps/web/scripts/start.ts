import { parseEnv } from "@streetthai/env";
import { createWideEventLogger } from "@streetthai/logging";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/bun-sql";
import { migrate } from "drizzle-orm/bun-sql/migrator";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const webDir = join(import.meta.dirname, "..");
const migrationsFolder = join(webDir, "drizzle");
const logger = createWideEventLogger({
  now: () => new Date(),
  write: (line) => process.stdout.write(`${line}\n`),
});

const evt = logger.startEvent("boot.database_ready");
try {
  evt.set({ railwayEnvironment: process.env["RAILWAY_ENVIRONMENT_NAME"] ?? null });
  const env = parseEnv(process.env);
  evt.set({
    databaseHost: new URL(env.DATABASE_URL).hostname,
    journalMigrationCount: journalMigrationCount(),
  });
  const db = drizzle({ connection: { url: env.DATABASE_URL, max: 1, idleTimeout: 1 } });
  await migrate(db, { migrationsFolder });
  const [applied] = await db.execute<{ count: number }>(
    sql`select count(*)::int as count from drizzle.__drizzle_migrations`,
  );
  evt.set({ appliedMigrationCount: applied?.count ?? 0 });
} catch (error) {
  evt.setError(error);
  evt.emit();
  process.exit(1);
}
evt.emit();

await import(join(webDir, ".output", "server", "index.mjs"));

function journalMigrationCount(): number {
  const journal: { entries: unknown[] } = JSON.parse(
    readFileSync(join(migrationsFolder, "meta", "_journal.json"), "utf8"),
  );
  return journal.entries.length;
}
