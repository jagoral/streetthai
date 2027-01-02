import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { fileURLToPath } from "node:url";

/** A Postgres with the tables of the app. To start one takes over a second on CI, so the files of a process share it. */
export const postgres = new PGlite();

await migrate(drizzle({ client: postgres }), {
  migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)),
});
