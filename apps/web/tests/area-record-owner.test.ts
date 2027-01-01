import { createDb } from "@streetthai/db";
import { parseDeviceRecord } from "@streetthai/progress";
import { getRxStorageMemory } from "rxdb/plugins/storage-memory";
import { expect, test } from "vitest";
import { createSessionStore, type LearnerSession } from "../src/billing/session-store.ts";
import { createMissedStore } from "../src/features/answer-drill/missed-store.ts";
import { createLineMemory } from "../src/features/daily-talk/line-memory.ts";
import { createMetDaysStore } from "../src/features/old-lines/met-days.ts";
import { createSavedNotes } from "../src/features/saved/saved-notes.ts";
import { createPlaceStore } from "../src/features/topics/places.ts";
import { createArea, onlyOwnerKey, ownerKey, toPartKey, vouch } from "../src/lib/area.ts";
import { enterArea, leaveArea, type SharedBrowser } from "../src/lib/area-owners.ts";
import { createAreaRecord, recordKey } from "../src/sync/area-record.ts";
import { createSync } from "../src/sync/create-sync.ts";
import { newSince } from "../src/sync/new-since.ts";
import { partLeftAreas } from "../src/sync/part-left-areas.ts";
import { fakeLocks } from "./exchange-walks.ts";
import { mapStorage } from "./map-storage.ts";
import { clock, today } from "./saved-walks.ts";

const ann: LearnerSession = { learnerId: "id-of-ann", email: "ann", token: "token-of-ann" };
const ben: LearnerSession = { learnerId: "id-of-ben", email: "ben", token: "token-of-ben" };
let names = 0;

const openBank = async () => {
  const db = await createDb({
    storage: getRxStorageMemory(),
    name: `of-the-owner-${(names += 1)}`,
  });
  await db.memoryBank.preload();
  return db;
};

function appOn(local: Map<string, string>) {
  const openStorage = () => mapStorage(local);
  const metDays = createMetDaysStore(openStorage, clock);
  return {
    openStorage,
    metDays,
    places: createPlaceStore(openStorage, metDays),
    missed: createMissedStore(openStorage),
    lines: createLineMemory(openStorage, metDays),
  };
}

/** What is new after a release gave `was` the id of a phrase that took the place of `no-ice`: `less-ice`. */
async function newAfterRename(
  ids: readonly string[],
  later: readonly string[] = [],
  noted: readonly string[] = [],
) {
  const local = new Map<string, string>();
  const { openStorage, lines, metDays, places, missed } = appOn(local);
  const db = await openBank();
  const record = createAreaRecord({
    openStorage,
    openMemoryBank: async () => db.memoryBank,
    inTurn: (work) => work(),
    today: () => today,
    newId: () => `id-${(names += 1)}`,
  });
  for (const id of ids) {
    lines.record(id, "passed");
    places.open({ id });
    places.meet({ id });
    metDays.miss(id, true);
    missed.record(id, "x", false);
  }
  await record.note();
  for (const [key, value] of local) local.set(key, value.replaceAll("was", "no-ice"));
  for (const id of noted) appOn(local).places.open({ id });
  if (noted.length > 0) await record.note();
  for (const id of later) appOn(local).places.open({ id });
  const { kept, now } = await record.look();
  await db.close();
  return newSince(kept?.entries, now.entries);
}

test.each([
  ["alone", ["was"]],
  ["before others", ["hello", "was", "how-much", "bye"]],
  ["beside the one that took its place, opened later", ["hello", "was", "how-much", "less-ice"]],
  ["beside the one that took its place, opened before", ["less-ice", "how-much", "was", "bye"]],
])("a phrase of the owner that a release renamed is not new, %s", async (_, ids) => {
  expect(await newAfterRename(ids)).toBeUndefined();
});

test("a renamed phrase that its owner opened again, and that was noted then, is not new", async () => {
  expect(await newAfterRename(["hello", "was", "how-much"], [], ["less-ice"])).toBeUndefined();
  expect(await newAfterRename(["was", "hello"], [], ["less-ice", "bye"])).toBeUndefined();
  const found = await newAfterRename(["hello", "was", "bye"], ["thank-you"], ["less-ice"]);
  expect(found?.phrases).toEqual(["thank-you"]);
});

test("after a rename only what somebody opened later is new", async () => {
  const found = await newAfterRename(["hello", "was", "how-much"], ["thank-you"]);
  expect(found?.phrases).toEqual(["thank-you"]);
  const again = await newAfterRename(["hello", "was", "how-much"], ["hello"]);
  expect(again?.phrases).toEqual(["hello"]);
});

test("a save that is tapped while the saved phrases are read is noted too", async () => {
  const local = new Map<string, string>();
  const openStorage = () => mapStorage(local);
  const db = await openBank();
  let reads = 0;
  const record = createAreaRecord({
    openStorage,
    openMemoryBank: async () => ({
      ...db.memoryBank,
      async documents() {
        const found = await db.memoryBank.documents();
        reads += 1;
        if (reads === 1)
          createSavedNotes(openStorage).keep({
            id: "hello",
            savedAt: `${today}T09:00:00.000Z`,
            tappedAt: `${today}T09:00:00.000Z`,
            isAfterRemoval: false,
          });
        return found;
      },
    }),
    inTurn: (work) => work(),
    today: () => today,
    newId: () => "id",
  });
  await record.note();
  const kept = parseDeviceRecord(local.get(recordKey) ?? null);
  await db.close();
  expect([...(kept?.entries.values() ?? [])]).toMatchObject([{ kind: "save", phraseId: "hello" }]);
});

/** The app of Ann in one browser, with a server that answers when it is told to. */
async function appOfAnn() {
  const local = new Map([[ownerKey, ann.learnerId]]);
  vouch(mapStorage(local), ann.token);
  const area = createArea(() => mapStorage(local));
  const session = createSessionStore(area.openStorage());
  session.write(ann);
  const db = await openBank();
  const { request } = fakeLocks();
  const browser: SharedBrowser = {
    area,
    openAll: () => mapStorage(local),
    inTurn: async (work) => void (await request("streetthai.area", work)),
    newName: () => `area-${(names += 1)}`,
    loadAnew: () => {},
  };
  const asked = Promise.withResolvers<void>();
  const fails = { note: false };
  const sync = createSync({
    browser,
    session,
    openDb: async () => {
      if (fails.note) throw new Error("the saved phrases cannot be read");
      return db;
    },
    openDatabase: async () => ({ memoryBank: db.memoryBank, close: async () => {} }),
    deleteDatabase: async () => {},
    emptyDatabase: async () => {},
    copyPass: async () => {},
    openLocks: () => ({ request, query: async () => ({}) }),
    fetch: () => {
      asked.resolve();
      return new Promise(() => {});
    },
    sleep: () => new Promise(() => {}),
    surroundings: { onSight: () => {}, onSignal: () => {}, onTap: () => {} },
    now: () => 0,
    today: () => today,
    newId: () => `id-${(names += 1)}`,
    onNews: () => {},
  });
  const { places } = appOn(local);
  const noted = () => local.get(recordKey) ?? "";
  return { local, area, session, browser, sync, places, noted, fails, isAsked: asked.promise, db };
}

test("a sign-out notes the last phrases also while a request is on its way", async () => {
  const { sync, places, noted, isAsked, db } = await appOfAnn();
  places.open({ id: "hello" });
  void sync.start();
  await isAsked;
  places.open({ id: "thank-you" });
  void sync.sendLast();
  for (let turn = 0; turn < 200 && !noted().includes("thank-you"); turn += 1)
    await new Promise((resolve) => setImmediate(resolve));
  expect(noted()).toContain("thank-you");
  await db.close();
});

test("a session ends also when nothing can be noted, and then only the owner is asked about the area", async () => {
  const { local, area, session, browser, sync, places, fails, db } = await appOfAnn();
  places.open({ id: "hello" });
  await sync.noteLast(() => {});
  places.open({ id: "thank-you" });
  fails.note = true;
  await sync.noteLast(() => session.write(null));
  expect(session.read()).toBeNull();
  expect(local.has(onlyOwnerKey)).toBe(true);

  await enterArea(browser, session, ben);
  fails.note = false;
  const bens = createArea(() => mapStorage(local));
  expect(bens.prefix()).not.toBe(area.prefix());
  expect(local.has(toPartKey)).toBe(true);
  const tab = createSessionStore(bens.openStorage());
  const { request } = fakeLocks();
  expect(tab.read()).toEqual(ben);
  await partLeftAreas({
    openAll: browser.openAll,
    newName: browser.newName,
    inAreaTurn: async (work) => void (await request("a", work)),
    inSavedTurn: async (work) => void (await request("b", work)),
    openDatabase: async () => ({ memoryBank: db.memoryBank, close: async () => {} }),
    today: () => today,
    newId: () => `id-${(names += 1)}`,
  });
  expect(local.get(ownerKey)).toBe(ann.learnerId);
  expect(local.has(toPartKey)).toBe(false);
  await db.close();
});

test("a sign-out is refused when a payment was opened after it had begun", async () => {
  const { browser, local, db } = await appOfAnn();
  await expect(leaveArea(browser, ann, async () => true)).rejects.toThrow("payment");
  expect(local.has("streetthai.area.v1")).toBe(false);
  await db.close();
});
