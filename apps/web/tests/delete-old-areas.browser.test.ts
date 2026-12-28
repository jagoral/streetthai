import { createDb, deleteDb, emptyDb } from "@streetthai/db";
import { newDeviceRecord, writeDeviceRecord } from "@streetthai/progress";
import { getRxStorageDexie } from "rxdb/plugins/storage-dexie";
import { afterEach, beforeEach, expect, test } from "vitest";
import { clearTestDatabases } from "../../../packages/db/tests/clear-test-databases.ts";
import { createClickSoundsSetting } from "../src/audio/click-sounds-setting.ts";
import { createMeaningsSetting } from "../src/features/phrases/meanings-setting.ts";
import { createNumbersFirst } from "../src/features/price-drill/numbers-first.tsx";
import { createPlaceStore } from "../src/features/topics/places.ts";
import { createEnglishFirst } from "../src/features/words/english-first.ts";
import {
  offeredToKey,
  areaKey,
  createArea,
  databaseBehind,
  ownerKey,
  removedKey,
} from "../src/lib/area.ts";
import {
  enterArea,
  removeLeftProgress,
  showsLeftProgress,
  type SharedBrowser,
} from "../src/lib/area-owners.ts";
import { createBrowserSessionStore } from "../src/billing/session-store.ts";
import { holdArea, whileUnheld } from "../src/sync/area-hold.ts";
import { createAreaRecord, onlyInTurn, recordKey } from "../src/sync/area-record.ts";
import { deleteOldAreas } from "../src/sync/delete-old-areas.ts";
import { createLeftProgress } from "../src/sync/left-progress.ts";
import { ProgressServer } from "./progress-server.ts";

const today = "2026-12-27";
const openAll = () => window.localStorage;
const openLocks = () => navigator.locks;
const inSavedTurn = onlyInTurn("delete-old-areas-test-saved");
let ids = 0;
const newId = () => `id-${(ids += 1)}`;

const old = "area-delete-test-ann:";
const next = "area-delete-test-next:";
const annSession = { learnerId: "id-of-ann", email: "ann", token: "old" };

const openDatabase = (name: string) => createDb({ storage: getRxStorageDexie(), name });

function deleteAll(changed: Partial<Parameters<typeof deleteOldAreas>[0]> = {}) {
  return deleteOldAreas({
    openAll,
    openLocks,
    inAreaTurn: onlyInTurn("delete-old-areas-test"),
    inSavedTurn,
    openDatabase,
    deleteDatabase: (name) => deleteDb({ storage: getRxStorageDexie(), name }),
    emptyDatabase: (name) => emptyDb({ storage: getRxStorageDexie(), name }),
    today: () => today,
    newId,
    ...changed,
  });
}

/** Somebody learned and saved in the area with this prefix, and exchanged. Then another area became the current one. */
async function leaveBehind(prefix: string, afterExchange?: "open" | "save") {
  localStorage.setItem(areaKey, prefix);
  const { openStorage, databaseName } = createArea(openAll);
  openStorage().setItem(ownerKey, "id-of-ann");
  openStorage().setItem("streetthai.session.v1", JSON.stringify(annSession));
  createPlaceStore(openStorage).open({ id: "hello" });
  const { memoryBank, reconcileEntitlement, close } = await openDatabase(databaseName());
  const at = new Date(`${today}T09:00:00.000Z`);
  await memoryBank.save("hello", at);
  const pass = { phase: "free_days", endsAt: at, isCancelled: false } as const;
  await reconcileEntitlement(
    { status: "free", expiresAt: null, passEndedAt: null, checkedAt: at, pass },
    at,
  );
  const area = createAreaRecord({
    openStorage,
    openMemoryBank: async () => memoryBank,
    inTurn: inSavedTurn,
    today: () => today,
    newId,
  });
  const request = await area.note();
  await area.receive(request, new ProgressServer().answer(request, today));
  if (afterExchange === "open") createPlaceStore(openStorage).open({ id: "bye" });
  if (afterExchange === "save") await memoryBank.save("bye", new Date(`${today}T10:00:00.000Z`));
  await close();
  localStorage.setItem(areaKey, next);
}

async function leftOf(prefix: string) {
  const databases = await indexedDB.databases();
  const name = databaseBehind(prefix);
  return {
    keys: Object.keys(localStorage).filter((key) => key.startsWith(prefix)),
    databases: databases.filter((one) => one.name?.includes(`-${name}--`)).length,
  };
}

/** The storage of a browser in which the app goes away when it wants to remove such a key. */
function stoppingWhen(isTheEnd: (key: string) => boolean) {
  return {
    getItem: (key: string) => localStorage.getItem(key),
    setItem: (key: string, value: string) => localStorage.setItem(key, value),
    removeItem: (key: string) => {
      if (isTheEnd(key)) throw new Error("the app is gone");
      localStorage.removeItem(key);
    },
    key: (index: number) => localStorage.key(index),
    length: localStorage.length,
  };
}

/** The storage of a browser that has no room left when the mark of a removal is written. */
function refusingMark() {
  return {
    ...stoppingWhen(() => false),
    setItem: (key: string, value: string) => {
      if (key.endsWith(removedKey)) throw new DOMException("full", "QuotaExceededError");
      localStorage.setItem(key, value);
    },
  };
}

const nothing = { keys: [], databases: 0 };

/** A connection as another tab has it. The browser asks it to close before it deletes the database. */
async function holdOpen(name: string) {
  const { promise, resolve } = Promise.withResolvers<IDBDatabase>();
  const opening = indexedDB.open(name);
  opening.addEventListener("success", () => resolve(opening.result));
  const database = await promise;
  const tab = { isAskedToClose: false, close: () => database.close() };
  database.addEventListener("versionchange", () => {
    tab.isAskedToClose = true;
    database.close();
  });
  return tab;
}

async function savedInFirst(): Promise<readonly string[]> {
  const { memoryBank, close } = await openDatabase(databaseBehind(""));
  const documents = await memoryBank.documents();
  await close();
  return documents.map(({ id }) => id).toSorted();
}

/** What the first area still knows of a Pass, and of its details. */
async function passesInFirst(): Promise<number> {
  const { entitlement, passDetails, close } = await openDatabase(databaseBehind(""));
  await Promise.all([entitlement.preload(), passDetails.preload()]);
  const count = entitlement.size + passDetails.size;
  await close();
  return count;
}

async function clear() {
  await clearTestDatabases("streetthai");
  localStorage.clear();
}
beforeEach(clear);
afterEach(clear);

test("an area that was signed out of goes, with its keys, its session and its database", async () => {
  await leaveBehind(old);
  expect((await leftOf(old)).databases).toBeGreaterThan(0);
  localStorage.setItem(`${next}streetthai.places.v2`, "of somebody else");

  await deleteAll();

  expect(await leftOf(old)).toEqual(nothing);
  expect(Object.keys(localStorage).toSorted()).toEqual([
    `${next}streetthai.places.v2`,
    "streetthai.area.v1",
  ]);
});

test("the first area goes without the settings of the device and without another area", async () => {
  const settings = [
    createClickSoundsSetting,
    createEnglishFirst,
    createNumbersFirst,
    createMeaningsSetting,
  ].map((create) => create(openAll));
  for (const setting of settings) setting.set(!setting.isOn());
  localStorage.setItem("theme", "dark");
  localStorage.setItem(`${next}streetthai.places.v2`, "of somebody else");
  const before = [areaKey, ...Object.keys(localStorage)].toSorted();
  expect(before).toHaveLength(7);
  await leaveBehind("");
  expect(await passesInFirst()).toBe(2);
  const { memoryBank, close } = await openDatabase(databaseBehind(next));
  await memoryBank.save("bye", new Date(`${today}T09:00:00.000Z`));
  await close();

  await deleteAll();

  expect(Object.keys(localStorage).toSorted()).toEqual([...before, offeredToKey].toSorted());
  expect(await savedInFirst()).toEqual([]);
  expect(await passesInFirst(), "the next person sees no Pass of hers").toBe(0);
  const other = await openDatabase(databaseBehind(next));
  expect(await other.memoryBank.documents()).toHaveLength(1);
  await other.close();
});

test.each(["open", "save"] as const)(
  "an area stays when the last tap in it, %s, was not sent",
  async (tap) => {
    await leaveBehind(old, tap);
    await deleteAll();
    const left = await leftOf(old);
    expect(left.databases).toBeGreaterThan(0);
    expect(left.keys).toContain(old + ownerKey);
  },
);

test("the current area, an area of nobody and one that never exchanged stay", async () => {
  await leaveBehind(old);
  const kept = await leftOf(old);
  localStorage.setItem(areaKey, old);
  await deleteAll();
  expect(await leftOf(old)).toEqual(kept);

  localStorage.setItem(areaKey, next);
  localStorage.removeItem(old + ownerKey);
  await deleteAll();
  expect((await leftOf(old)).keys).toContain(`${old}streetthai.places.v2`);

  localStorage.setItem(old + ownerKey, "id-of-ann");
  localStorage.removeItem(old + recordKey);
  await deleteAll();
  expect((await leftOf(old)).keys).toContain(`${old}streetthai.places.v2`);
});

test("an area stays while a tab holds it, and goes after that", async () => {
  await leaveBehind(old);
  const { promise: tabIsGone, resolve: closeTab } = Promise.withResolvers<void>();
  const { promise: isHeld, resolve: held } = Promise.withResolvers<void>();
  const tab = navigator.locks.request(`streetthai.in-area:${old}`, { mode: "shared" }, () => {
    held();
    return tabIsGone;
  });
  await isHeld;
  await deleteAll();
  expect((await leftOf(old)).keys).toContain(old + recordKey);

  closeTab();
  await tab;
  await deleteAll();
  expect(await leftOf(old)).toEqual(nothing);
});

test("a deletion that stops half-way goes on at the next start", async () => {
  await leaveBehind(old);
  let removals = 0;
  await deleteAll({ openAll: () => stoppingWhen(() => (removals += 1) > 1) });
  expect((await leftOf(old)).keys).toContain(old + recordKey);

  await deleteAll();
  expect(await leftOf(old)).toEqual(nothing);
});

test("a removal of progress that was never sent also goes on after a stop half-way", async () => {
  await leaveBehind(old);
  localStorage.setItem(old + recordKey, writeDeviceRecord(newDeviceRecord("never-sent")));
  localStorage.setItem(old + removedKey, "1");
  await deleteAll({ openAll: () => stoppingWhen((key) => key === old + recordKey) });
  expect((await leftOf(old)).keys.toSorted()).toEqual(
    [recordKey, removedKey, ownerKey].map((key) => old + key).toSorted(),
  );

  await deleteAll();
  expect(await leftOf(old)).toEqual(nothing);
});

/** This tab with its session, in the area that is the current one. */
function openTab() {
  const area = createArea(openAll);
  const browser: SharedBrowser = {
    area,
    openAll,
    inTurn: onlyInTurn("delete-old-areas-test"),
    newName: newId,
    loadAnew: () => {},
  };
  area.prefix();
  return { browser, session: createBrowserSessionStore(area.openStorage) };
}

test("progress that was removed goes, also what was not sent, and the device starts empty", async () => {
  await leaveBehind(old, "save");
  localStorage.setItem(areaKey, old);
  const { browser, session } = openTab();
  expect(await removeLeftProgress(browser, session)).toBe(false);

  session.write(null);
  expect(await removeLeftProgress(browser, session)).toBe(true);
  expect(createPlaceStore(createArea(openAll).openStorage).read().opened).toEqual([]);
  await deleteAll();

  expect(await leftOf(old)).toEqual(nothing);
});

test("progress of nobody cannot be removed, nor from a tab that is not in the current area", async () => {
  await leaveBehind(old);
  localStorage.setItem(areaKey, old);
  const { browser, session } = openTab();
  session.write(null);
  localStorage.setItem(areaKey, next);
  expect(await removeLeftProgress(browser, session)).toBe(false);

  localStorage.setItem(areaKey, old);
  localStorage.removeItem(old + ownerKey);
  expect(await removeLeftProgress(browser, session)).toBe(false);
  expect(localStorage.getItem(areaKey)).toBe(old);
  expect(localStorage.getItem(old + removedKey)).toBeNull();
});

test.each([
  ["the first area", ""],
  ["a later area", old],
])("when the browser refuses to write the mark, %s stays as it was", async (_, prefix) => {
  await leaveBehind(prefix);
  if (prefix === "") localStorage.removeItem(areaKey);
  else localStorage.setItem(areaKey, prefix);
  const { browser, session } = openTab();
  session.write(null);
  const before = { ...localStorage };

  await expect(removeLeftProgress({ ...browser, openAll: refusingMark }, session)).rejects.toThrow(
    "full",
  );

  expect({ ...localStorage }).toEqual(before);
  expect(await removeLeftProgress(browser, session)).toBe(true);
});

test.each([
  ["everything", undefined, true],
  ["not the last phrase", "save", false],
] as const)("Settings knows when the account holds %s", async (_, afterExchange, isAllSent) => {
  await leaveBehind(old, afterExchange);
  localStorage.setItem(areaKey, old);
  const { browser, session } = openTab();
  const { memoryBank, close } = await openDatabase(databaseBehind(old));
  const record = createAreaRecord({
    openStorage: browser.area.openStorage,
    openMemoryBank: async () => memoryBank,
    inTurn: inSavedTurn,
    today: () => today,
    newId,
  });
  const loads: (string | undefined)[] = [];
  const left = createLeftProgress(
    { ...browser, loadAnew: (address) => void loads.push(address) },
    session,
    record,
    () => Promise.reject(new Error("nothing is hidden")),
  );
  expect(showsLeftProgress(browser, session)).toBe(false);
  session.write(null);

  expect(showsLeftProgress(browser, session)).toBe(true);
  expect(await left.isAllSent(browser.area.prefix())).toBe(isAllSent);
  await left.remove(browser.area.prefix());
  await close();

  expect(loads).toEqual(["/"]);
  await deleteAll();
  expect(await leftOf(old)).toEqual(nothing);
});

test("somebody who signs in after the removal and before the deletion gets a new area", async () => {
  await leaveBehind(old);
  localStorage.setItem(areaKey, old);
  const left = openTab();
  left.session.write(null);
  await removeLeftProgress(left.browser, left.session);
  createPlaceStore(createArea(openAll).openStorage).open({ id: "thank-you" });
  const after = openTab();

  await enterArea(after.browser, after.session, annSession);
  await deleteAll();

  const now = createArea(openAll);
  expect(now.prefix()).not.toBe(old);
  expect(now.openStorage().getItem(ownerKey)).toBe("id-of-ann");
  expect(await leftOf(old)).toEqual(nothing);
});

test("what a tab from before the areas learns after the deletion stays, and only the owner is asked about it", async () => {
  await leaveBehind("");
  const oldTab = createPlaceStore(openAll);
  oldTab.read();
  await deleteAll();
  expect(await savedInFirst()).toEqual([]);

  oldTab.open({ id: "bye" });
  await deleteAll();

  expect(createPlaceStore(openAll).read().opened).toEqual(["hello", "bye"]);
  expect(localStorage.getItem(ownerKey)).toBeNull();
  expect(localStorage.getItem(offeredToKey), "it wrote back what Ann had learned").toBe(
    "id-of-ann",
  );
});

test("the first area is emptied, and what a tab from before the areas saves in it later stays, and only the owner is asked about it", async () => {
  await leaveBehind("");
  const oldTab = await holdOpen("rxdb-dexie-streetthai--0--memory_bank");
  await deleteAll();
  expect(oldTab.isAskedToClose).toBe(false);
  oldTab.close();
  expect(await savedInFirst()).toEqual([]);
  expect(localStorage.getItem(ownerKey)).toBeNull();

  const { memoryBank, close } = await openDatabase(databaseBehind(""));
  await memoryBank.save("bye", new Date(`${today}T10:00:00.000Z`));
  await close();
  await deleteAll();
  expect(await savedInFirst()).toEqual(["bye"]);
});

test("the first area is also emptied when its owner removes the progress", async () => {
  await leaveBehind("", "save");
  localStorage.setItem(removedKey, "1");
  await deleteAll();
  expect(await savedInFirst()).toEqual([]);
  expect(localStorage.getItem(ownerKey)).toBeNull();
});

test("a tab holds its area from the moment it has an owner, and never one of nobody", async () => {
  const prefix = "area-delete-test-hold:";
  localStorage.setItem(areaKey, prefix);
  const tab = new EventTarget();
  const addEventListener = tab.addEventListener.bind(tab);
  holdArea({ addEventListener }, createArea(openAll), openLocks);
  const isFree = async () => {
    let isUnheld = false;
    await whileUnheld(prefix, openLocks, async () => void (isUnheld = true));
    return isUnheld;
  };
  expect(await isFree()).toBe(true);

  localStorage.setItem(prefix + ownerKey, "id-of-ann");
  tab.dispatchEvent(new StorageEvent("storage", { key: prefix + ownerKey }));

  expect(await isFree()).toBe(false);
});
