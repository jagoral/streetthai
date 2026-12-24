import { addRxPlugin, createRxDatabase, type RxDatabase } from "rxdb";
import { RxDBMigrationSchemaPlugin } from "rxdb/plugins/migration-schema";
import { getRxStorageDexie } from "rxdb/plugins/storage-dexie";
import { afterEach, beforeEach, expect, test } from "vitest";
import { createDb, type StreetThaiDb } from "../index.ts";
import { clearTestDatabases } from "./clear-test-databases.ts";

const TEST_DB_NAME = "streetthai-memory-bank-test";
const NOON = new Date("2026-12-24T12:00:00.000Z");
const EXPIRES = new Date("2027-03-24T12:00:00.000Z");
const text = { type: "string" };
const id = { type: "string", maxLength: 64 };
const textOrNull = { type: ["string", "null"] };

/** The two collections as the app shipped them before the Memory Bank, copied and never imported. */
const shippedCollections = {
  learner_settings: {
    schema: {
      version: 0,
      primaryKey: "id",
      type: "object",
      properties: { id, politeParticle: { type: "string", enum: ["krap", "ka"] } },
      required: ["id", "politeParticle"],
      additionalProperties: false as const,
    },
  },
  entitlement: {
    schema: {
      version: 1,
      primaryKey: "id",
      type: "object",
      properties: {
        id,
        status: { type: "string", enum: ["free", "thailand_pass", "subscription"] },
        expiresAt: textOrNull,
        passEndedAt: textOrNull,
        checkedAt: text,
        highWaterAt: text,
      },
      required: ["id", "status", "expiresAt", "passEndedAt", "checkedAt", "highWaterAt"],
      additionalProperties: false as const,
    },
    migrationStrategies: { 1: (document: object) => document },
  },
};

/** The Memory Bank as it is on disk, for a look at what the app itself does not show. */
const memoryBankOnDisk = {
  memory_bank: {
    schema: {
      version: 0,
      primaryKey: "id",
      type: "object",
      properties: { id: { type: "string", maxLength: 128 }, savedAt: text },
      required: ["id", "savedAt"],
      additionalProperties: false as const,
    },
  },
};

beforeEach(async () => {
  addRxPlugin(RxDBMigrationSchemaPlugin);
  await clearTestDatabases(TEST_DB_NAME);
});

afterEach(async () => {
  await clearTestDatabases(TEST_DB_NAME);
});

test("a phone that used the app before the Memory Bank keeps its settings and its Pass, and can save", async () => {
  const before = await openRaw();
  const { learner_settings, entitlement } = await before.addCollections(shippedCollections);
  await learner_settings.insert({ id: "default", politeParticle: "ka" });
  await entitlement.insert({
    id: "default",
    status: "thailand_pass",
    expiresAt: EXPIRES.toISOString(),
    passEndedAt: null,
    checkedAt: NOON.toISOString(),
    highWaterAt: NOON.toISOString(),
  });
  await before.close();

  for (const expected of [[], ["how-much"]]) {
    await withDb(async (db) => {
      expect(db.politeParticle()).toBe("ka");
      expect(db.readOfflineEntitlement(NOON)).toMatchObject({
        status: "thailand_pass",
        hasPaidAccess: true,
        expiresAt: EXPIRES,
      });
      expect(savedIds(db)).toEqual(expected);
      await db.memoryBank.save("how-much", NOON);
    });
  }
});

test("saves, removals and saving again are all there after the app closes and opens", async () => {
  await withDb(async (db) => {
    await db.memoryBank.save("how-much", NOON);
    await db.memoryBank.save("pay-cash", NOON);
    await db.memoryBank.save("check-bill", NOON);
  });
  await withDb(async (db) => {
    expect(savedIds(db)).toEqual(["check-bill", "pay-cash", "how-much"]);
    await db.memoryBank.remove(["how-much", "pay-cash"]);
    expect(savedIds(db)).toEqual(["check-bill"]);
  });
  await withDb(async (db) => {
    expect(savedIds(db)).toEqual(["check-bill"]);
    await db.memoryBank.save("how-much", NOON);
  });
  await withDb(async (db) => {
    expect(savedIds(db)).toEqual(["how-much", "check-bill"]);
  });
});

test("a phrase put back takes its old place, also after the app opens again", async () => {
  await withDb(async (db) => {
    await db.memoryBank.save("how-much", NOON);
    const payCash = await db.memoryBank.save("pay-cash", NOON);
    await db.memoryBank.save("check-bill", NOON);
    await db.memoryBank.remove([payCash.id]);
    await db.memoryBank.restore([payCash]);
  });
  await withDb(async (db) => {
    expect(savedIds(db)).toEqual(["check-bill", "pay-cash", "how-much"]);
  });
});

test("a removed phrase leaves a deleted document, and saving it again makes that one live", async () => {
  await withDb(async (db) => {
    await db.memoryBank.save("how-much", NOON);
    await db.memoryBank.remove(["how-much"]);
  });
  expect(await onDisk("how-much")).toMatchObject({ id: "how-much", _deleted: true });

  await withDb((db) => db.memoryBank.save("how-much", NOON));
  expect(await onDisk("how-much")).toMatchObject({ id: "how-much", _deleted: false });
});

test("a save that the disk refuses fails, shows nothing as saved, and the next one works", async () => {
  const disk = { isFull: false };
  await withDb(async (db) => {
    disk.isFull = true;
    await expect(db.memoryBank.save("how-much", NOON)).rejects.toThrow("the disk is full");
    expect(savedIds(db)).toEqual([]);
    disk.isFull = false;
    await db.memoryBank.save("pay-cash", NOON);
    expect(savedIds(db)).toEqual(["pay-cash"]);
  }, dexieThatCanFill(disk));
  await withDb(async (db) => {
    expect(savedIds(db)).toEqual(["pay-cash"]);
  });
});

test("a phone without room for the Memory Bank still opens its settings and its Pass", async () => {
  await withDb((db) => db.savePoliteParticle("ka"));
  const storage = getRxStorageDexie();
  const withoutRoom: DexieStorage = {
    ...storage,
    createStorageInstance: (params) =>
      params.collectionName === "memory_bank"
        ? Promise.reject(new Error("the disk is full"))
        : storage.createStorageInstance(params),
  };
  await withDb(async (db) => {
    expect(db.politeParticle()).toBe("ka");
    expect(db.memoryBank.phrases()).toBeUndefined();
    await expect(db.memoryBank.save("how-much", NOON)).rejects.toThrow("could not open");
  }, withoutRoom);
});

function savedIds(db: StreetThaiDb): string[] {
  return (db.memoryBank.phrases() ?? []).map((phrase) => phrase.id);
}

type DexieStorage = ReturnType<typeof getRxStorageDexie>;

async function withDb(
  use: (db: StreetThaiDb) => Promise<unknown>,
  storage: DexieStorage = getRxStorageDexie(),
): Promise<void> {
  const db = await createDb({ storage, name: TEST_DB_NAME });
  try {
    await Promise.all([
      db.learnerSettings.preload(),
      db.entitlement.preload(),
      db.memoryBank.preload(),
    ]);
    await use(db);
  } finally {
    await db.close();
  }
}

function openRaw(): Promise<RxDatabase> {
  return createRxDatabase({ storage: getRxStorageDexie(), name: TEST_DB_NAME });
}

/** The stored document with this id, also when it is deleted. */
async function onDisk(phraseId: string): Promise<unknown> {
  const raw = await openRaw();
  try {
    const { memory_bank } = await raw.addCollections(memoryBankOnDisk);
    const [document] = await memory_bank.storageInstance.findDocumentsById([phraseId], true);
    return document;
  } finally {
    await raw.close();
  }
}

interface Disk {
  isFull: boolean;
}

/** Dexie storage whose writes fail while the disk is full. */
function dexieThatCanFill(disk: Disk): DexieStorage {
  const storage = getRxStorageDexie();
  const createStorageInstance: DexieStorage["createStorageInstance"] = async (params) => {
    const instance = await storage.createStorageInstance(params);
    const write = instance.bulkWrite.bind(instance);
    instance.bulkWrite = (rows, context) => {
      if (disk.isFull) return Promise.reject(new Error("the disk is full"));
      return write(rows, context);
    };
    return instance;
  };
  return { ...storage, createStorageInstance };
}
