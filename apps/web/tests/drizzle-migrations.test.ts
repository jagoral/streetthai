import { authSchema, progressSchema } from "@streetthai/api";
import { entitlementsSchema } from "@streetthai/entitlements";
import { getTableConfig } from "drizzle-orm/pg-core";
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

const drizzleDir = new URL("../drizzle/", import.meta.url);

interface MigrationJournal {
  entries: { tag: string }[];
}

const migrationSql = (): string => {
  const journal: MigrationJournal = JSON.parse(
    readFileSync(new URL("meta/_journal.json", drizzleDir), "utf8"),
  );
  return journal.entries
    .map(({ tag }) => readFileSync(new URL(`${tag}.sql`, drizzleDir), "utf8"))
    .join("\n");
};

test("the journaled migrations create every auth, progress and entitlement table and column, snake_case", () => {
  const sql = migrationSql();
  const tables = [
    ...Object.values(authSchema),
    ...Object.values(progressSchema),
    ...Object.values(entitlementsSchema),
  ].map((table) => getTableConfig(table));

  expect(tables.map(({ name }) => name).toSorted()).toEqual([
    "account",
    "learner_entitlements",
    "learner_progress",
    "paddle_webhook_events",
    "session",
    "user",
    "verification",
  ]);
  for (const { name, columns } of tables) {
    const created = new RegExp(`CREATE TABLE "${name}" \\(([^;]+)\\);`).exec(sql)?.[1] ?? "";
    expect(created, `CREATE TABLE "${name}"`).not.toBe("");
    for (const column of columns) expect(column.name).toMatch(/^[a-z][a-z0-9]*(_[a-z0-9]+)*$/);
    const missing = columns.filter(
      (column) =>
        !created.includes(`"${column.name}"`) &&
        !sql.includes(`ALTER TABLE "${name}" ADD COLUMN "${column.name}" `),
    );
    expect(missing.map((column) => `${name}.${column.name}`)).toEqual([]);
  }
  expect(sql).toContain('CREATE UNIQUE INDEX "paddle_webhook_events_pass_grant_txn_unique"');
  expect(sql).toContain('CREATE UNIQUE INDEX "paddle_webhook_events_pass_refund_txn_unique"');
});
