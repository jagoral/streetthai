import { areaKey, foundKey, keysOf, laterAreasKey, type AreaStorage } from "../lib/area.ts";

/**
 * Looks once after a loss for the databases of later areas, and marks each one without a key, or nothing would lead to
 * it any more. The question then finds it. Nobody waits for this. A browser that cannot list them is asked again at the
 * next start.
 */
export async function findLaterAreas(
  openAll: () => AreaStorage,
  listDatabases = databasesHere,
): Promise<void> {
  try {
    if (openAll().getItem(laterAreasKey) === null) return;
    const databases = await listDatabases();
    const all = openAll();
    const keys = keysOf(all);
    for (const name of databases) {
      const prefix = `${/^rxdb-dexie-streetthai-(area-.+?)--/.exec(name)?.[1] ?? ""}:`;
      const isKnown = all.getItem(areaKey) === prefix || keys.some((key) => key.startsWith(prefix));
      if (prefix !== ":" && !isKnown) all.setItem(prefix + foundKey, "1");
    }
    all.removeItem(laterAreasKey);
  } catch {
    return;
  }
}

async function databasesHere(): Promise<readonly string[]> {
  return (await indexedDB.databases()).map(({ name }) => name ?? "");
}
