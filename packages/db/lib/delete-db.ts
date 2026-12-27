import { removeRxDatabase } from "rxdb";
import type { CreateDbOptions } from "./create-db.ts";

/**
 * Deletes the database with this name, which `createDb` opened on Dexie storage, from IndexedDB. No tab may have it open. RxDB empties its databases and leaves
 * them there, so they are deleted after that. A browser that cannot list them keeps them, empty.
 */
export async function deleteDb<TInternals, TInstanceCreationOptions>({
  storage,
  name,
}: Required<CreateDbOptions<TInternals, TInstanceCreationOptions>>): Promise<void> {
  await removeRxDatabase(name, storage);
  const all = (await indexedDB.databases?.()) ?? [];
  const emptied = all.flatMap((one) =>
    one.name?.startsWith(`rxdb-dexie-${name}--`) === true ? one.name : [],
  );
  await Promise.all(emptied.map(deleteEmptied));
}

/** Where a connection is still open, the browser deletes it once that is closed. Nobody waits for it. */
function deleteEmptied(name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase(name);
    request.addEventListener("success", () => resolve());
    request.addEventListener("blocked", () => resolve());
    request.addEventListener("error", () => reject(request.error));
  });
}
