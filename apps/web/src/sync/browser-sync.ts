import { createDb, deleteDb, emptyDb, type StreetThaiDb } from "@streetthai/db";
import { getRxStorageDexie } from "rxdb/plugins/storage-dexie";
import { createSync, type Sync, type SyncOptions } from "./create-sync.ts";

export interface BrowserSyncOptions extends Omit<
  SyncOptions,
  "openDb" | "openDatabase" | "deleteDatabase" | "emptyDatabase" | "openLocks" | "copyPass"
> {
  readonly openDb: () => Promise<StreetThaiDb>;
}

/** The sync on the real databases and locks of the browser. It loads after the page can be used. */
export function createBrowserSync(options: BrowserSyncOptions): Sync {
  const storage = getRxStorageDexie();
  return createSync({
    ...options,
    openLocks: () => navigator.locks,
    openDatabase: (name) => createDb({ storage, name }),
    deleteDatabase: (name) => deleteDb({ storage, name }),
    emptyDatabase: (name) => emptyDb({ storage, name }),
    async copyPass(name) {
      await copyPass(await options.openDb(), () => createDb({ storage, name }));
    },
  });
}

/** Notes the Pass that one database knows in another one, with the latest moment that this device has seen. */
export async function copyPass(
  from: Pick<StreetThaiDb, "entitlementCache">,
  openNext: () => Promise<Pick<StreetThaiDb, "reconcileEntitlement" | "close">>,
): Promise<void> {
  const pass = from.entitlementCache();
  if (pass === undefined) return;
  const next = await openNext();
  try {
    await next.reconcileEntitlement(pass, pass.highWaterAt);
  } finally {
    await next.close();
  }
}
