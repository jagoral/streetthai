import { drizzle } from "drizzle-orm/bun-sql";
import * as schema from "./db/schema.ts";

/**
 * Drizzle over Bun's built-in Postgres client, pointed at the Neon branch for this environment.
 */
export function createDatabase(databaseUrl: string) {
  return drizzle({ connection: { url: databaseUrl, max: 5 }, schema });
}

export type Database = ReturnType<typeof createDatabase>;
