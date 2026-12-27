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
  const names = await namesBehind(name);
  await Promise.all(names.map(deleteEmptied));
}

/**
 * Takes everything out of the database with this name and leaves it there. A tab that has it open can go on writing
 * into it. Rejects where the browser cannot list its databases.
 */
export async function emptyDb({ name }: { readonly name: string }): Promise<void> {
  if (indexedDB.databases === undefined) throw new DatabasesUnlistedError();
  const names = await namesBehind(name);
  await Promise.all(names.filter((one) => !one.endsWith(ofRxDb)).map(emptyOne));
}

class DatabasesUnlistedError extends Error {
  constructor() {
    super("This browser cannot list its databases");
    this.name = "DatabasesUnlistedError";
  }
}

/** What RxDB notes about its own collections. A tab that has them open needs it. */
const ofRxDb = "--_rxdb_internal";

async function namesBehind(name: string): Promise<readonly string[]> {
  const all = (await indexedDB.databases?.()) ?? [];
  return all.flatMap((one) =>
    one.name?.startsWith(`rxdb-dexie-${name}--`) === true ? one.name : [],
  );
}

function emptyOne(name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open(name);
    opening.addEventListener("error", () => reject(opening.error));
    opening.addEventListener("success", () => {
      const database = opening.result;
      const stores = [...database.objectStoreNames];
      if (stores.length === 0) {
        database.close();
        resolve();
        return;
      }
      const work = database.transaction(stores, "readwrite");
      for (const store of stores) work.objectStore(store).clear();
      const end = (settle: () => void) => () => {
        database.close();
        settle();
      };
      work.addEventListener("complete", end(resolve));
      work.addEventListener(
        "abort",
        end(() => reject(work.error)),
      );
    });
  });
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
