import { addRxPlugin, createRxDatabase, type RxCollection, type RxJsonSchema } from "rxdb";
import { RxDBMigrationSchemaPlugin } from "rxdb/plugins/migration-schema";
import { getRxStorageDexie } from "rxdb/plugins/storage-dexie";

/** The cached Entitlement as the app wrote it before the monthly Thailand Pass. */
export interface OldEntitlement {
  readonly id: string;
  readonly status: string;
  readonly expiresAt: string | null;
  readonly passEndedAt: string | null;
  readonly checkedAt: string;
  readonly highWaterAt: string;
}

/** An app from before the monthly Thailand Pass, in a tab of its own. */
export interface OldTab {
  open(name: string): Promise<void>;
  write(document: OldEntitlement): Promise<void>;
  read(): Promise<OldEntitlement | undefined>;
  close(): Promise<void>;
}

declare global {
  interface Window {
    oldTab?: OldTab;
  }
}

/** What this version stored. The test fails when the newer app needs another shape under the same version. */
const schema: RxJsonSchema<OldEntitlement> = {
  version: 1,
  primaryKey: "id",
  type: "object",
  properties: {
    id: { type: "string", maxLength: 64 },
    status: { type: "string", enum: ["free", "thailand_pass", "subscription"] },
    expiresAt: { type: ["string", "null"] },
    passEndedAt: { type: ["string", "null"] },
    checkedAt: { type: "string" },
    highWaterAt: { type: "string" },
  },
  required: ["id", "status", "expiresAt", "passEndedAt", "checkedAt", "highWaterAt"],
  additionalProperties: false,
};

interface OldCollections {
  readonly entitlement: RxCollection<OldEntitlement>;
}

let collection: RxCollection<OldEntitlement> | undefined;

function opened(): RxCollection<OldEntitlement> {
  if (collection === undefined) throw new Error("The old tab has no database");
  return collection;
}

window.oldTab = {
  async open(name) {
    addRxPlugin(RxDBMigrationSchemaPlugin);
    const database = await createRxDatabase({ name, storage: getRxStorageDexie() });
    const { entitlement } = await database.addCollections<OldCollections>({
      entitlement: { schema, migrationStrategies: { 1: (document) => document } },
    });
    collection = entitlement;
  },
  async write(document) {
    const { error } = await opened().bulkUpsert([document]);
    if (error.length > 0) throw new Error("The old tab could not write");
  },
  async read() {
    const [document] = await opened().storageInstance.findDocumentsById(["default"], false);
    return document;
  },
  async close() {
    await opened().database.close();
  },
};
