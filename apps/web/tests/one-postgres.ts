import { PGlite } from "@electric-sql/pglite";
import { dataDir } from "@electric-sql/pglite-prepopulatedfs";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { fileURLToPath } from "node:url";

/**
 * A Postgres with the tables of the app. To start one takes over a second on CI, so the files of a process share it. It
 * begins with the empty database that PGlite ships for its version, because to set one up takes most of that time.
 */
export const postgres = await PGlite.create({ loadDataDir: await dataDir() });

await migrate(drizzle({ client: postgres }), {
  migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)),
});
