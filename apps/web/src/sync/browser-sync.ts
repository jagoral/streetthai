import { createDb, deleteDb, emptyDb } from "@streetthai/db";
import { getRxStorageDexie } from "rxdb/plugins/storage-dexie";
import { createSync, type Sync, type SyncOptions } from "./create-sync.ts";

export type BrowserSyncOptions = Omit<
  SyncOptions,
  "openDatabase" | "deleteDatabase" | "emptyDatabase" | "openLocks"
>;

/** The sync on the real databases and locks of the browser. It loads after the page can be used. */
export function createBrowserSync(options: BrowserSyncOptions): Sync {
  const storage = getRxStorageDexie();
  return createSync({
    ...options,
    openLocks: () => navigator.locks,
    openDatabase: (name) => createDb({ storage, name }),
    deleteDatabase: (name) => deleteDb({ storage, name }),
    emptyDatabase: (name) => emptyDb({ storage, name }),
  });
}
