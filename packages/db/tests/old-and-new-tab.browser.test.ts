import { MS_PER_DAY } from "@streetthai/entitlements/client";
import { getRxStorageDexie } from "rxdb/plugins/storage-dexie";
import { afterEach, beforeEach, expect, test } from "vitest";
import { createDb, type StreetThaiDb } from "../index.ts";
import { clearTestDatabases } from "./clear-test-databases.ts";
import type { OldEntitlement, OldTab } from "./old-tab.ts";

const NAME = "streetthai-old-and-new-tab-test";
const now = new Date("2026-12-28T09:00:00.000Z");
const later = (days: number) => new Date(now.getTime() + days * MS_PER_DAY);

/** A Pass of 90 days with 41 left, as the app on phones today has stored it. */
const paid: OldEntitlement = {
  id: "default",
  status: "thailand_pass",
  expiresAt: later(41).toISOString(),
  passEndedAt: null,
  checkedAt: now.toISOString(),
  highWaterAt: now.toISOString(),
};
const freeDays = {
  status: "subscription",
  expiresAt: later(7),
  passEndedAt: null,
  checkedAt: now,
  pass: { phase: "free_days", endsAt: later(7), isCancelled: false },
  freeDays: 0,
  offlineAllowanceDays: 0,
} as const;

const ends: (() => Promise<void>)[] = [];

beforeEach(() => clearTestDatabases(NAME));

afterEach(async () => {
  for (const end of ends.splice(0).toReversed()) await end();
  await clearTestDatabases(NAME);
});

test("the new app opens beside an old tab, and both go on with the same Pass", async () => {
  const old = await openOldTab();
  await old.write(paid);

  const app = await openNewApp();
  expect(app.readOfflineEntitlement(now)).toMatchObject({
    status: "thailand_pass",
    hasPaidAccess: true,
    expiresAt: later(41),
  });
  expect(await old.read()).toMatchObject(paid);

  const checkedAgain = { ...paid, checkedAt: later(1).toISOString() };
  await old.write(checkedAgain);
  await expect.poll(() => app.entitlementCache()?.checkedAt).toEqual(later(1));
  expect(app.readOfflineEntitlement(now).hasPaidAccess).toBe(true);
});

test("an answer that changes nothing about the Pass does not write its details again", async () => {
  const written = new Set<string>();
  const app = await openNewApp((collection) => written.add(collection));
  await app.reconcileEntitlement(freeDays, now);
  expect([...written]).toEqual(["pass_details", "entitlement"]);
  written.clear();

  await app.reconcileEntitlement({ ...freeDays, checkedAt: later(1) }, later(1));
  expect([...written]).toEqual(["entitlement"]);
  written.clear();

  const pass = { ...freeDays.pass, isCancelled: true };
  await app.reconcileEntitlement({ ...freeDays, pass, checkedAt: later(2) }, later(2));
  expect([...written]).toEqual(["pass_details", "entitlement"]);
  await expect.poll(() => app.entitlementCache()?.pass?.isCancelled).toBe(true);
});

test("without a signal the updated app keeps a Pass that the old one stored", async () => {
  const old = await openOldTab();
  await old.write(paid);
  await closeLast();

  const app = await openNewApp();
  expect(app.readOfflineEntitlement(later(40)).hasPaidAccess).toBe(true);
  expect(app.readOfflineEntitlement(later(47)).inOfflineAllowance).toBe(true);
  expect(app.readOfflineEntitlement(later(48)).passEndedAt).toEqual(later(41));
});

test("free days that start in the new app stay whole while the old tab writes the same state", async () => {
  const old = await openOldTab();
  await old.write(paid);
  const app = await openNewApp();
  await app.reconcileEntitlement(freeDays, now);

  const seen = await old.read();
  expect(seen).toMatchObject({ status: "subscription", expiresAt: later(7).toISOString() });
  await old.write({ ...paid, ...seen, checkedAt: later(1).toISOString() });
  await expect.poll(() => app.entitlementCache()?.checkedAt).toEqual(later(1));
  const shown = app.readOfflineEntitlement(now);
  expect(shown.pass).toEqual({ phase: "free_days", endsAt: later(7), isCancelled: false });
  expect(shown.offlineAllowanceEndsAt).toEqual(later(7));
});

test("a paid month that only the old tab has seen stays open, and the next answer names it", async () => {
  const old = await openOldTab();
  const app = await openNewApp();
  await app.reconcileEntitlement(freeDays, now);
  const month = { ...paid, status: "subscription", expiresAt: later(38).toISOString() };
  await old.write(month);

  await expect.poll(() => app.entitlementCache()?.expiresAt).toEqual(later(38));
  expect(app.readOfflineEntitlement(later(8))).toMatchObject({ hasPaidAccess: true, pass: null });

  const pass = { phase: "paid", endsAt: later(38), isCancelled: false } as const;
  await app.reconcileEntitlement({ ...freeDays, expiresAt: later(38), pass }, later(8));
  expect(app.readOfflineEntitlement(later(8)).pass).toEqual({
    phase: "paid",
    endsAt: later(38),
    isCancelled: false,
  });
});

test("an app that is closed between its two writes keeps the earlier Pass whole", async () => {
  const app = await openNewApp();
  await app.reconcileEntitlement(freeDays, now);
  const before = app.readOfflineEntitlement(now);
  const written = app.passDetails.insert({
    id: `subscription|${later(38).toISOString()}|`,
    pass: { phase: "paid", endsAt: later(38).toISOString(), isCancelled: false },
    freeDays: 0,
    offlineAllowanceDays: 7,
  });
  await written.when("settled");
  await closeLast();

  const again = await openNewApp();
  expect(again.readOfflineEntitlement(now)).toEqual(before);
});

test("the old app opens the storage of the new one, so a release can be taken back", async () => {
  const app = await openNewApp();
  await app.reconcileEntitlement(freeDays, now);
  await closeLast();

  const old = await openOldTab();
  expect(await old.read()).toMatchObject({
    status: "subscription",
    expiresAt: later(7).toISOString(),
  });
});

test("a sign-out leaves no details of the Pass on the device", async () => {
  const app = await openNewApp();
  await app.reconcileEntitlement(freeDays, now);
  await app.clearEntitlement(now);
  await expect.poll(() => app.passDetails.toArray.map(({ pass }) => pass)).toEqual([null]);
});

async function openNewApp(onWrite?: (collection: string) => void): Promise<StreetThaiDb> {
  const storage = getRxStorageDexie();
  const db = await createDb({
    storage: onWrite === undefined ? storage : withWrites(storage, onWrite),
    name: NAME,
  });
  ends.push(() => db.close());
  await Promise.all([db.entitlement.preload(), db.passDetails.preload()]);
  return db;
}

/** The same storage, which also tells of each write into one of our collections. */
function withWrites(
  storage: ReturnType<typeof getRxStorageDexie>,
  onWrite: (collection: string) => void,
): ReturnType<typeof getRxStorageDexie> {
  return {
    ...storage,
    async createStorageInstance(params) {
      const instance = await storage.createStorageInstance(params);
      const write = instance.bulkWrite.bind(instance);
      instance.bulkWrite = (rows, context) => {
        if (!params.collectionName.startsWith("_")) onWrite(params.collectionName);
        return write(rows, context);
      };
      return instance;
    },
  };
}

/** The old app runs in a frame, with a copy of RxDB of its own, as in another tab. */
async function openOldTab(): Promise<OldTab> {
  const frame = document.createElement("iframe");
  document.body.append(frame);
  const code = document.createElement("script");
  code.type = "module";
  code.src = new URL("./old-tab.ts", import.meta.url).href;
  frame.contentDocument?.head.append(code);
  await expect.poll(() => frame.contentWindow?.oldTab).toBeDefined();
  const tab = frame.contentWindow?.oldTab;
  if (tab === undefined) throw new Error("The old tab did not open");
  await tab.open(NAME);
  ends.push(async () => {
    await tab.close();
    frame.remove();
  });
  return tab;
}

async function closeLast(): Promise<void> {
  await ends.pop()?.();
}
