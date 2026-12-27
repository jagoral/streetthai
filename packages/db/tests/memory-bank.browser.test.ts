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

test("what another device did replaces a time, brings back a removed phrase and removes one, for good", async () => {
  const [early, late] = ["2026-12-20T12:00:00.000Z", "2026-12-26T12:00:00.000Z"];
  await withDb(async ({ memoryBank }) => {
    for (const phraseId of ["how-much", "pay-cash", "check-bill"]) {
      await memoryBank.save(phraseId, NOON);
    }
    await memoryBank.remove(["pay-cash"]);
    await memoryBank.change({
      save: [
        { id: "how-much", savedAt: late },
        { id: "pay-cash", savedAt: early },
        { id: "hello", savedAt: early },
      ],
      remove: ["check-bill", "never-saved"],
    });
    expect(memoryBank.phrases()).toEqual([
      { id: "how-much", savedAt: late },
      { id: "hello", savedAt: early },
      { id: "pay-cash", savedAt: early },
    ]);
  });
  await withDb(async ({ memoryBank }) => {
    expect(await memoryBank.documents()).toMatchObject([
      { id: "check-bill", isRemoved: true },
      { id: "hello", savedAt: early, isRemoved: false },
      { id: "how-much", savedAt: late, isRemoved: false },
      { id: "pay-cash", savedAt: early, isRemoved: false },
    ]);
  });
});

test("a refused look at the documents or a refused change rejects, and works at the next try", async () => {
  const disk: Disk = {};
  const change = { save: [{ id: "hello", savedAt: NOON.toISOString() }], remove: ["how-much"] };
  await withDb(async (db) => {
    const { memoryBank } = db;
    await memoryBank.save("how-much", NOON);
    disk.refuses = "reads";
    await expect(memoryBank.documents()).rejects.toThrow("the disk is full");
    disk.refuses = "writes";
    await expect(memoryBank.change(change)).rejects.toThrow("the disk is full");
    disk.refuses = undefined;
    expect(savedIds(db)).toEqual(["how-much"]);
    await memoryBank.change(change);
    expect(savedIds(db)).toEqual(["hello"]);
    expect(await memoryBank.documents()).toHaveLength(2);
  }, dexieOn(disk));
});

test("after the disk refuses a read or a write, the same tap works once there is room again", async () => {
  const disk: Disk = {};
  await withDb(async (db) => {
    const { memoryBank } = db;
    const howMuch = await memoryBank.save("how-much", NOON);
    await memoryBank.save("pay-cash", NOON);
    const attempts = [
      {
        ids: ["check-bill", "pay-cash", "how-much"],
        run: () => memoryBank.save("check-bill", NOON),
      },
      { ids: ["check-bill", "pay-cash"], run: () => memoryBank.remove(["how-much"]) },
    ];
    for (const { ids, run } of attempts) {
      const before = savedIds(db);
      for (const refused of ["reads", "writes"] as const) {
        disk.refuses = refused;
        await expect(run()).rejects.toThrow("the disk is full");
        disk.refuses = undefined;
        expect(savedIds(db)).toEqual(before);
      }
      await run();
      expect(savedIds(db)).toEqual(ids);
    }
    disk.refuses = "writes";
    await expect(memoryBank.restore([howMuch])).rejects.toThrow("the disk is full");
    disk.refuses = undefined;
    expect(savedIds(db)).toEqual(["check-bill", "pay-cash"]);
    await memoryBank.restore([howMuch]);
    expect(savedIds(db)).toEqual(["check-bill", "pay-cash", "how-much"]);
  }, dexieOn(disk));
});

test("a refused save rejects, shows nothing as saved, and leaves nothing on the disk", async () => {
  const disk: Disk = {};
  await withDb(async (db) => {
    disk.refuses = "writes";
    await expect(db.memoryBank.save("how-much", NOON)).rejects.toThrow("the disk is full");
    expect(savedIds(db)).toEqual([]);
    disk.refuses = undefined;
  }, dexieOn(disk));
  expect(await onDisk("how-much")).toBeUndefined();
});

test("several phrases are removed in one write, so a disk that fills up cannot split them", async () => {
  const disk: Disk = {};
  await withDb(async (db) => {
    await db.memoryBank.save("how-much", NOON);
    await db.memoryBank.save("pay-cash", NOON);
    disk.onWrite = () => {
      disk.refuses = "writes";
    };
    await db.memoryBank.remove(["how-much", "pay-cash"]);
    expect(savedIds(db)).toEqual([]);
  }, dexieOn(disk));
});

test("a phrase that another tab changes at the same moment is still removed", async () => {
  const disk: Disk = {};
  await withDb(async (db) => {
    await db.memoryBank.save("how-much", NOON);
    await db.memoryBank.save("pay-cash", NOON);
    disk.onWrite = async (writeAsOtherTab) => {
      disk.onWrite = undefined;
      await writeAsOtherTab("pay-cash");
    };
    await db.memoryBank.remove(["how-much", "pay-cash"]);
    expect(savedIds(db)).toEqual([]);
  }, dexieOn(disk));
  expect(await onDisk("pay-cash")).toMatchObject({ _deleted: true });
});

test("phrases that could not be read once load at the next try", async () => {
  await withDb((db) => db.memoryBank.save("how-much", NOON));
  const disk: Disk = {};
  const db = await createDb({ storage: dexieOn(disk), name: TEST_DB_NAME });
  try {
    disk.refuses = "reads";
    await db.memoryBank.preload();
    expect(savedIds(db)).toBeUndefined();
    disk.refuses = undefined;
    await db.memoryBank.preload();
    expect(savedIds(db)).toEqual(["how-much"]);
  } finally {
    await db.close();
  }
});

test("saves that were asked for before the app closes are there in their order", async () => {
  await withDb((db) => {
    for (const phraseId of ["how-much", "pay-cash", "check-bill"]) {
      void db.memoryBank.save(phraseId, NOON);
    }
    return Promise.resolve();
  });
  await withDb(async (db) => {
    expect(savedIds(db)).toEqual(["check-bill", "pay-cash", "how-much"]);
  });
});

test("a phone where RxDB cannot create the Memory Bank still opens its settings and its Pass", async () => {
  await withDb((db) => db.savePoliteParticle("ka"));
  const storage = getRxStorageDexie();
  const refusing: DexieStorage = {
    ...storage,
    createStorageInstance: (params) =>
      params.collectionName === "memory_bank" ? refuse() : storage.createStorageInstance(params),
  };
  await withDb(async (db) => {
    await expect(db.memoryBank.save("how-much", NOON)).rejects.toThrow("the disk is full");
    expectOnlyMemoryBankMissing(db);
  }, refusing);
});

test("a phone where IndexedDB refuses one more database still opens its settings and its Pass", async () => {
  const name = `${TEST_DB_NAME}-refused`;
  await clearTestDatabases(name);
  const first = await createDb({ storage: getRxStorageDexie(), name });
  await first.savePoliteParticle("ka");
  await first.close();
  const asked = Promise.withResolvers<void>();
  const storage = getRxStorageDexie({
    async onCreate(_database, created) {
      if (!created.endsWith("--memory_bank")) return;
      await asked.promise;
      await refuse();
    },
  });
  const db = await createDb({ storage, name });
  try {
    const loading = db.memoryBank.preload();
    await Promise.all([db.learnerSettings.preload(), db.entitlement.preload()]);
    asked.resolve();
    await loading;
    for (const attempt of ["first", "second"]) {
      await expect(db.memoryBank.save(attempt, NOON)).rejects.toThrow("the disk is full");
      await db.memoryBank.preload();
    }
    expectOnlyMemoryBankMissing(db);
  } finally {
    await db.close();
    await clearTestDatabases(name);
  }
});

test("a Pass and a polite word that the disk refused once can be stored at the next try", async () => {
  const disk: Disk = {};
  const pass = {
    status: "thailand_pass",
    expiresAt: EXPIRES,
    passEndedAt: null,
    checkedAt: NOON,
  } as const;
  await withDb(async (db) => {
    for (const refused of ["reads", "writes"] as const) {
      disk.refuses = refused;
      await db.reconcileEntitlement(pass, NOON).catch(() => undefined);
      await db.savePoliteParticle("ka").catch(() => undefined);
    }
    disk.refuses = undefined;
    await db.reconcileEntitlement(pass, NOON);
    await db.savePoliteParticle("ka");
  }, dexieOn(disk));
  await withDb(async (db) => {
    expect(db.readOfflineEntitlement(NOON).hasPaidAccess).toBe(true);
    expect(db.politeParticle()).toBe("ka");
  });
});

function expectOnlyMemoryBankMissing(db: StreetThaiDb): void {
  expect(db.politeParticle()).toBe("ka");
  expect(db.readOfflineEntitlement(NOON).status).toBe("free");
  expect(db.memoryBank.phrases()).toBeUndefined();
}

function savedIds(db: StreetThaiDb): string[] | undefined {
  return db.memoryBank.phrases()?.map((phrase) => phrase.id);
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
  /** Set it once the database is open, which itself reads and writes. */
  refuses?: "reads" | "writes" | undefined;
  /** Runs before each write that is not refused, with a way to change a document as another tab would. */
  onWrite?: ((writeAsOtherTab: (id: string) => Promise<void>) => Promise<void> | void) | undefined;
}

function refuse(): Promise<never> {
  return Promise.reject(new Error("the disk is full"));
}

/** Dexie storage on a disk that can refuse to read or write. */
function dexieOn(disk: Disk): DexieStorage {
  const storage = getRxStorageDexie();
  return {
    ...storage,
    async createStorageInstance(params) {
      const instance = await storage.createStorageInstance(params);
      const { bulkWrite, findDocumentsById, query } = instance;
      const writeAsOtherTab = async (changedId: string) => {
        const [previous] = await findDocumentsById.call(instance, [changedId], false);
        if (previous === undefined) return;
        const { _meta, _rev } = previous;
        const document = { ...previous, _rev: `${_rev}other`, _meta: { lwt: _meta.lwt + 1 } };
        await bulkWrite.call(instance, [{ previous, document }], "other-tab");
      };
      instance.bulkWrite = async (...write) => {
        if (disk.refuses === "writes") return refuse();
        await disk.onWrite?.(writeAsOtherTab);
        return bulkWrite.apply(instance, write);
      };
      instance.findDocumentsById = (...read) =>
        disk.refuses === "reads" ? refuse() : findDocumentsById.apply(instance, read);
      instance.query = (...read) =>
        disk.refuses === "reads" ? refuse() : query.apply(instance, read);
      return instance;
    },
  };
}
