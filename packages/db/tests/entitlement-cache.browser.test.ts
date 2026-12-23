import { MS_PER_DAY } from "@streetthai/entitlements/client";
import { createRxDatabase } from "rxdb";
import { getRxStorageDexie } from "rxdb/plugins/storage-dexie";
import { afterEach, beforeEach, expect, test } from "vitest";
import { createDb, ENTITLEMENT_CACHE_ID, entitlementCacheSchema } from "../index.ts";

const TEST_DB_NAME = "streetthai-entitlement-cache-test";
const DAY_0 = new Date("2026-01-01T00:00:00.000Z");

const addDays = (base: Date, days: number): Date => new Date(base.getTime() + days * MS_PER_DAY);

beforeEach(async () => {
  await clearTestDatabases(TEST_DB_NAME);
});

afterEach(async () => {
  await clearTestDatabases(TEST_DB_NAME);
});

test("persists entitlement cache across DB close and reopen and retains paid access through expiresAt + 7d", async () => {
  const expiresAt = addDays(DAY_0, 90);
  const db = await createDb({ storage: getRxStorageDexie(), name: TEST_DB_NAME });

  try {
    await db.entitlement.preload();
    await db.reconcileEntitlement(
      { status: "thailand_pass", expiresAt, passEndedAt: null, checkedAt: DAY_0 },
      DAY_0,
    );
  } finally {
    await db.close();
  }

  const reopened = await createDb({ storage: getRxStorageDexie(), name: TEST_DB_NAME });
  try {
    await reopened.entitlement.preload();
    expect(entitlementCacheSchema.parse(reopened.entitlement.get(ENTITLEMENT_CACHE_ID))).toEqual({
      id: ENTITLEMENT_CACHE_ID,
      status: "thailand_pass",
      expiresAt: expiresAt.toISOString(),
      passEndedAt: null,
      checkedAt: DAY_0.toISOString(),
      highWaterAt: DAY_0.toISOString(),
    });

    const activeDay = await reopened.evaluateEntitlement(addDays(DAY_0, 89));
    expect(activeDay).toMatchObject({
      status: "thailand_pass",
      hasPaidAccess: true,
      inOfflineAllowance: false,
    });

    const allowanceDay = await reopened.evaluateEntitlement(addDays(DAY_0, 96));
    expect(allowanceDay).toMatchObject({
      status: "thailand_pass",
      hasPaidAccess: true,
      inOfflineAllowance: true,
      offlineAllowanceEndsAt: addDays(DAY_0, 97),
    });

    const expiredDay = await reopened.evaluateEntitlement(addDays(DAY_0, 97));
    expect(expiredDay).toMatchObject({
      status: "free",
      hasPaidAccess: false,
      inOfflineAllowance: false,
      expiresAt: null,
      passEndedAt: expiresAt,
    });
  } finally {
    await reopened.close();
  }
});

test("a phone that saved its access before the end date existed keeps the access", async () => {
  const expiresAt = addDays(DAY_0, 90);
  const earlier = await createRxDatabase({ storage: getRxStorageDexie(), name: TEST_DB_NAME });
  const text = { type: "string" };
  const { entitlement } = await earlier.addCollections({
    entitlement: {
      schema: {
        version: 0,
        primaryKey: "id",
        type: "object",
        properties: {
          id: { type: "string", maxLength: 64 },
          status: { type: "string", enum: ["free", "thailand_pass", "subscription"] },
          expiresAt: { type: ["string", "null"] },
          checkedAt: text,
          highWaterAt: text,
        },
        required: ["id", "status", "expiresAt", "checkedAt", "highWaterAt"],
        additionalProperties: false,
      },
    },
  });
  await entitlement.insert({
    id: ENTITLEMENT_CACHE_ID,
    status: "thailand_pass",
    expiresAt: expiresAt.toISOString(),
    checkedAt: DAY_0.toISOString(),
    highWaterAt: DAY_0.toISOString(),
  });
  await earlier.close();

  const db = await createDb({ storage: getRxStorageDexie(), name: TEST_DB_NAME });
  try {
    await db.entitlement.preload();
    expect(db.readOfflineEntitlement(addDays(DAY_0, 1))).toMatchObject({
      status: "thailand_pass",
      hasPaidAccess: true,
      expiresAt,
      passEndedAt: null,
    });
    expect(db.readOfflineEntitlement(addDays(DAY_0, 97)).passEndedAt).toEqual(expiresAt);
  } finally {
    await db.close();
  }
});

test("monotonic highWaterAt resists backward device-clock shifts across reopen", async () => {
  const expiresAt = addDays(DAY_0, 90);
  const db = await createDb({ storage: getRxStorageDexie(), name: TEST_DB_NAME });

  try {
    await db.entitlement.preload();
    await db.reconcileEntitlement(
      { status: "subscription", expiresAt, passEndedAt: null, checkedAt: DAY_0 },
      DAY_0,
    );
    const expired = await db.evaluateEntitlement(addDays(DAY_0, 98));
    expect(expired.hasPaidAccess).toBe(false);
    expect(expired.highWaterAt).toEqual(addDays(DAY_0, 98));
  } finally {
    await db.close();
  }

  const reopened = await createDb({ storage: getRxStorageDexie(), name: TEST_DB_NAME });
  try {
    await reopened.entitlement.preload();
    const rolledBack = await reopened.evaluateEntitlement(addDays(DAY_0, 10));
    expect(rolledBack).toMatchObject({
      status: "free",
      hasPaidAccess: false,
      inOfflineAllowance: false,
      highWaterAt: addDays(DAY_0, 98),
    });
  } finally {
    await reopened.close();
  }
});

test("online refresh immediately reconciles local cache to server truth while keeping highWaterAt monotonic", async () => {
  const expiresAt = addDays(DAY_0, 90);
  const db = await createDb({ storage: getRxStorageDexie(), name: TEST_DB_NAME });

  try {
    await db.entitlement.preload();
    await db.reconcileEntitlement(
      { status: "thailand_pass", expiresAt, passEndedAt: null, checkedAt: DAY_0 },
      addDays(DAY_0, 20),
    );
    expect(db.readOfflineEntitlement(addDays(DAY_0, 20)).hasPaidAccess).toBe(true);

    const refunded = await db.reconcileEntitlement(
      { status: "free", expiresAt: null, passEndedAt: null, checkedAt: addDays(DAY_0, 5) },
      addDays(DAY_0, 5),
    );
    expect(refunded).toEqual({
      status: "free",
      expiresAt: null,
      passEndedAt: null,
      checkedAt: addDays(DAY_0, 5),
      highWaterAt: addDays(DAY_0, 20),
    });
    expect(db.readOfflineEntitlement(addDays(DAY_0, 5))).toMatchObject({
      status: "free",
      hasPaidAccess: false,
      inOfflineAllowance: false,
      highWaterAt: addDays(DAY_0, 20),
    });
  } finally {
    await db.close();
  }
});

async function clearTestDatabases(nameFragment: string): Promise<void> {
  const databases = await indexedDB.databases();
  const matching = databases
    .map((entry) => entry.name)
    .filter((name): name is string => typeof name === "string" && name.includes(nameFragment));

  await Promise.all(
    matching.map(
      (name) =>
        new Promise<void>((resolve, reject) => {
          const request = indexedDB.deleteDatabase(name);
          request.addEventListener("success", () => resolve(), { once: true });
          request.addEventListener(
            "error",
            () => reject(request.error ?? new Error(`Failed to delete ${name}`)),
            { once: true },
          );
          request.addEventListener(
            "blocked",
            () =>
              reject(
                new Error(
                  `Deletion of IndexedDB database "${name}" was blocked by an open connection`,
                ),
              ),
            { once: true },
          );
        }),
    ),
  );
}
