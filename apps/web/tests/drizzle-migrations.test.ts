import { authSchema } from "@streetthai/api";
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

test("the journaled migrations create every auth table and column, snake_case", () => {
  const sql = migrationSql();
  const tables = Object.values(authSchema).map((table) => getTableConfig(table));

  expect(tables.map(({ name }) => name).toSorted()).toEqual([
    "account",
    "session",
    "user",
    "verification",
  ]);
  for (const { name, columns } of tables) {
    const created = new RegExp(`CREATE TABLE "${name}" \\(([^;]+)\\);`).exec(sql)?.[1] ?? "";
    expect(created, `CREATE TABLE "${name}"`).not.toBe("");
    for (const column of columns) {
      expect(column.name).toMatch(/^[a-z]+(_[a-z]+)*$/);
      expect(created).toContain(`"${column.name}"`);
    }
  }
});
