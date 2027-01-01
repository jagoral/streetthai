import { createDb, deleteDb, emptyDb } from "@streetthai/db";
import { isConfirmed } from "@streetthai/progress";
import { getRxStorageDexie } from "rxdb/plugins/storage-dexie";
import { afterEach, beforeEach, expect, test } from "vitest";
import { clearTestDatabases } from "../../../packages/db/tests/clear-test-databases.ts";
import { lastAccessKey } from "../src/billing/last-access.ts";
import { AnsweredElsewhereError } from "../src/features/account/answered-elsewhere.ts";
import { createBrowserSessionStore } from "../src/billing/session-store.ts";
import { politeWordKey, startedKey } from "../src/db/learner-voice-store.ts";
import { createMissedStore, missedKey } from "../src/features/answer-drill/missed-store.ts";
import { conversationKey } from "../src/features/conversation/conversation-store.ts";
import { createLineMemory } from "../src/features/daily-talk/line-memory.ts";
import { foodMemoryKey } from "../src/features/food/food-text.ts";
import { createMetDaysStore } from "../src/features/old-lines/met-days.ts";
import { askedKey } from "../src/features/saved/ask-to-keep.ts";
import { createPlaceStore } from "../src/features/topics/places.ts";
import {
  offeredToKey,
  areaKey,
  createArea,
  databaseBehind,
  ownerKey,
  removedKey,
  foundKey,
  storageBehind,
  vouch,
} from "../src/lib/area.ts";
import { createAreaRecord, onlyInTurn, type AreaRecord } from "../src/sync/area-record.ts";
import { deleteOldAreas } from "../src/sync/delete-old-areas.ts";
import { claimsKey, findAllUnclaimed, findUnclaimed } from "../src/sync/unclaimed.ts";
import { ProgressServer } from "./progress-server.ts";

const openAll = () => window.localStorage;
const inAreaTurn = onlyInTurn("unclaimed-test");
const inSavedTurn = onlyInTurn("unclaimed-test-saved");
const guest = "area-unclaimed-guest:";
const mine = "area-unclaimed-ann:";
const ann = { learnerId: "id-of-ann", email: "ann", token: "t" };
const openDatabase = (name: string) => createDb({ storage: getRxStorageDexie(), name });
let day = 25;
let ids = 0;
const today = () => `2027-01-${day}`;
const newId = () => `id-${(ids += 1)}`;
const clock = { now: () => new Date(2027, 0, day, 9) };
const open: (() => Promise<void>)[] = [];

async function clear() {
  await Promise.all(open.splice(0).map((close) => close()));
  await clearTestDatabases("streetthai");
  localStorage.clear();
  day = 25;
}
beforeEach(clear);
afterEach(clear);

/** What somebody did in an area without an account. */
async function learnAsGuest(prefix: string, opened: readonly string[], saved: readonly string[]) {
  const places = createPlaceStore(() => storageBehind(localStorage, prefix));
  for (const id of opened) places.open({ id });
  const { memoryBank, close } = await openDatabase(databaseBehind(prefix));
  for (const id of saved) await memoryBank.save(id, new Date(`${today()}T09:00:00.000Z`));
  await close();
}

/** Ann is signed in, in her own area. `change` replaces a part of her record. */
async function annIsHere(
  change: (record: AreaRecord) => Partial<AreaRecord> = () => ({}),
  openOther = openDatabase,
  openOwn: () => Promise<unknown> = async () => {},
) {
  localStorage.setItem(areaKey, mine);
  localStorage.setItem(mine + ownerKey, ann.learnerId);
  vouch(storageBehind(localStorage, mine), ann.token);
  const area = createArea(openAll);
  const session = createBrowserSessionStore(area.openStorage);
  session.write(ann);
  const { memoryBank, close } = await openDatabase(area.databaseName());
  open.push(close);
  await memoryBank.preload();
  const record = createAreaRecord({
    openStorage: area.openStorage,
    openMemoryBank: async () => memoryBank,
    inTurn: inSavedTurn,
    today,
    newId,
  });
  const options = {
    area,
    openAll,
    session,
    record: { ...record, ...change(record) },
    inAreaTurn,
    inSavedTurn,
    openDatabase: openOther,
    openOwn,
    today,
    newId,
  };
  return {
    session,
    record,
    find: () => findUnclaimed(options),
    findAll: () => findAllUnclaimed(options),
    /** The same look, on a device that would tell when a database is opened. */
    findWithoutDatabase: () =>
      findUnclaimed({ ...options, openDatabase: () => Promise.reject(new Error("opened")) }),
    storage: area.openStorage(),
    opened: () => createPlaceStore(area.openStorage).read().opened,
    saved: () => memoryBank.phrases()?.map(({ id }) => id),
  };
}

/** The next start of the app, which deletes old areas. */
function startAgain(changed: Partial<Parameters<typeof deleteOldAreas>[0]> = {}) {
  return deleteOldAreas({
    openAll,
    openLocks: () => navigator.locks,
    inAreaTurn,
    inSavedTurn,
    openDatabase,
    deleteDatabase: (name) => deleteDb({ storage: getRxStorageDexie(), name }),
    emptyDatabase: (name) => emptyDb({ storage: getRxStorageDexie(), name }),
    today,
    newId,
    ...changed,
  });
}

test.each([
  ["the first area", ""],
  ["a later area", guest],
])("a yes brings the progress of %s into the account, and the old area goes", async (_, prefix) => {
  await learnAsGuest(prefix, ["hello", "thank-you"], ["hello"]);
  const tab = await annIsHere();
  createPlaceStore(() => tab.storage).open({ id: "how-much" });
  const question = await tab.find();
  expect(question).toMatchObject({ found: { opened: 2, saved: 1 } });

  await question?.yes();

  expect(tab.opened()).toEqual(["how-much", "hello", "thank-you"]);
  expect(tab.saved()).toEqual(["hello"]);
  const server = new ProgressServer();
  const request = await tab.record.note();
  expect(isConfirmed(await tab.record.receive(request, server.answer(request, today())))).toBe(
    true,
  );
  expect(server.account.entries.has("phrase:thank-you")).toBe(true);
  expect(await tab.find()).toBeUndefined();

  await startAgain();
  expect(
    Object.keys(localStorage).filter((key) => key !== areaKey && !key.startsWith(mine)),
  ).toEqual(prefix === "" ? [offeredToKey] : []);
  expect(tab.opened()).toHaveLength(3);
});

test("a name comes along where there is none here, and a choice that was made here stays", async () => {
  await learnAsGuest(guest, ["hello"], []);
  localStorage.setItem(guest + conversationKey, '{"name":"Ann"}');
  localStorage.setItem(guest + politeWordKey, "krap");
  localStorage.setItem(guest + lastAccessKey, "of nobody");
  const tab = await annIsHere();
  tab.storage.setItem(politeWordKey, "ka");
  await tab.record.note();

  await (await tab.find())?.yes();

  expect(tab.storage.getItem(conversationKey)).toBe('{"name":"Ann"}');
  expect(tab.storage.getItem(politeWordKey)).toBe("ka");
  expect(tab.storage.getItem(lastAccessKey)).toBeNull();
  expect(tab.session.read()).toEqual(ann);
});

test("the food choices of a guest come along with a yes only where there are none here", async () => {
  await learnAsGuest(guest, ["hello"], []);
  localStorage.setItem(guest + foodMemoryKey, "of a guest");
  const tab = await annIsHere();
  tab.storage.setItem(foodMemoryKey, "of Ann");
  await tab.record.note();

  await (await tab.find())?.yes();

  expect(tab.storage.getItem(foodMemoryKey)).toBe("of Ann");
  await startAgain();
  expect(localStorage.getItem(guest + foodMemoryKey)).toBeNull();
});

test("a no after another tab has said yes is refused, because it would change nothing", async () => {
  await learnAsGuest(guest, ["hello"], []);
  const tab = await annIsHere();
  const [one, two] = [await tab.find(), await tab.find()];
  await one?.yes();
  await expect(two?.no()).rejects.toThrow(AnsweredElsewhereError);
  expect(tab.opened()).toEqual(["hello"]);
});

test("a no is final for this progress, and more progress is asked about anew", async () => {
  await learnAsGuest(guest, ["hello"], []);
  const tab = await annIsHere();
  await (await tab.find())?.no();
  day += 1;
  expect(await tab.findWithoutDatabase()).toBeUndefined();
  expect(tab.opened()).toEqual([]);

  await learnAsGuest(guest, ["thank-you"], []);
  expect(await tab.find()).toMatchObject({ found: { opened: 2, saved: 0 } });
});

test("after a wrong no, Settings still finds all of it, and a yes brings it into the account", async () => {
  await learnAsGuest("", ["hello"], []);
  await learnAsGuest(guest, ["thank-you"], ["how-much"]);
  const tab = await annIsHere();
  await (await tab.find())?.no();
  await (await tab.find())?.no();
  expect(await tab.find()).toBeUndefined();

  const all = await tab.findAll();
  expect(all.map(({ found }) => found)).toEqual(
    expect.arrayContaining([
      { opened: 1, saved: 0, phrases: ["hello"] },
      { opened: 1, saved: 1, phrases: ["how-much", "thank-you"] },
    ]),
  );
  for (const question of all) await question.yes();
  expect(tab.opened()).toHaveLength(2);
  expect(tab.saved()).toEqual(["how-much"]);
  expect(await tab.findAll()).toEqual([]);
});

test("Settings offers nothing while nobody is signed in, and nothing of somebody else", async () => {
  await learnAsGuest(guest, ["hello"], []);
  const tab = await annIsHere();
  localStorage.setItem(guest + ownerKey, "id-of-ben");
  expect(await tab.findAll()).toEqual([]);
  localStorage.removeItem(guest + ownerKey);
  tab.session.write(null);
  expect(await tab.findAll()).toEqual([]);
});

test("the answer of one person says nothing for the next one, and lasts longer than their area", async () => {
  await learnAsGuest(guest, ["hello"], []);
  const tab = await annIsHere();
  await (await tab.find())?.no();
  const claims = localStorage.getItem(guest + claimsKey) ?? "";
  expect(claims).toContain(ann.learnerId);
  localStorage.setItem(guest + claimsKey, claims.replaceAll(ann.learnerId, "id-of-ben"));
  expect(await tab.find()).toMatchObject({ found: { opened: 1 } });
});

test("nothing is asked about somebody's own area, or while nobody is signed in", async () => {
  const tab = await annIsHere();
  await learnAsGuest(guest, ["hello"], []);
  localStorage.setItem(guest + ownerKey, "id-of-ben");
  expect(await tab.find()).toBeUndefined();

  localStorage.removeItem(guest + ownerKey);
  tab.session.write(null);
  expect(await tab.find()).toBeUndefined();
});

test("progress without a phrase is asked about too", async () => {
  answers(guest).record("hello", "Yes.", false);
  const tab = await annIsHere();
  expect(await tab.find()).toMatchObject({ found: { opened: 0, saved: 0, phrases: [] } });
});

test("somebody who was only checked on lines in a talk is asked about them, and a yes brings them along", async () => {
  const guestMet = createMetDaysStore(() => storageBehind(localStorage, guest), clock);
  const guestLines = createLineMemory(() => storageBehind(localStorage, guest), guestMet);
  guestLines.record("eaten-yet", "passed");
  guestLines.record("from-canada", "passed");
  const tab = await annIsHere();
  const metDays = createMetDaysStore(() => tab.storage, clock);
  const lines = createLineMemory(() => tab.storage, metDays);
  lines.record("im-a-nurse", "passed");
  const question = await tab.find();
  expect(question).toMatchObject({ found: { opened: 1, saved: 0, phrases: ["eaten-yet"] } });

  await question?.yes();
  await startAgain();

  const checked = ["eaten-yet", "from-canada", "im-a-nurse"];
  expect(checked.filter((id) => lines.read().knownLine(id).isNew)).toEqual([]);
  expect(Object.keys(localStorage).filter((key) => key.startsWith(guest))).toEqual([]);
});

test("a yes that stops half-way loses nothing, and the next yes counts nothing twice", async () => {
  await learnAsGuest(guest, ["hello"], ["hello"]);
  const stopped = await annIsHere(({ take }) => ({
    take: async (other) => {
      await take(other);
      throw new Error("the app is gone");
    },
  }));
  await expect((await stopped.find())?.yes()).rejects.toThrow("the app is gone");
  expect(localStorage.getItem(guest + removedKey)).toBeNull();
  await open.pop()?.();

  const tab = await annIsHere();
  await (await tab.find())?.yes();
  const request = await tab.record.note();
  expect(request.entries.filter(({ kind }) => kind === "save")).toHaveLength(1);
  expect(tab.saved()).toEqual(["hello"]);
  expect(localStorage.getItem(guest + removedKey)).toBe("1");
});

test("while it is open whether all here is hers, nothing else is asked, and a yes from before takes nothing", async () => {
  await learnAsGuest(guest, ["hello"], []);
  const tab = await annIsHere();
  const question = await tab.find();
  tab.session.write({ ...ann, token: "of the next sign-in" });

  await expect(question?.yes()).rejects.toThrow("somebody else is signed in now");

  expect(tab.opened()).toEqual([]);
  expect(await tab.find()).toBeUndefined();
  expect(await tab.findAll()).toEqual([]);
  expect(localStorage.getItem(guest + removedKey)).toBeNull();
});

test("an answer after the person has signed out changes nothing", async () => {
  await learnAsGuest(guest, ["hello"], []);
  const tab = await annIsHere();
  const question = await tab.find();
  tab.session.write(null);
  await expect(question?.yes()).rejects.toThrow("somebody else is signed in now");
  expect(tab.opened()).toEqual([]);
  expect(localStorage.getItem(guest + removedKey)).toBeNull();
});

test.each([
  ["opened", "", ["bye"], []],
  ["saved", "", [], ["bye"]],
  ["opened", guest, ["bye"], []],
  ["saved", guest, [], ["bye"]],
])(
  "a phrase that a forgotten tab %s after the yes, in the area '%s', is asked about and not lost",
  async (_, prefix, opened, saved) => {
    await learnAsGuest(prefix, ["hello"], ["hello"]);
    const tab = await annIsHere();
    await (await tab.find())?.yes();
    await learnAsGuest(prefix, opened, saved);

    await startAgain();
    await startAgain();

    const question = await tab.find();
    expect(question).toMatchObject({
      found: { opened: opened.length, saved: saved.length },
    });
    await question?.yes();
    expect(tab.opened()).toHaveLength(1 + opened.length);
    expect(tab.saved()).toHaveLength(1 + saved.length);
    const { entries } = await tab.record.note();
    expect(entries.filter(({ kind }) => kind === "save")).toHaveLength(1 + saved.length);

    await startAgain();
    expect(localStorage.getItem(prefix + removedKey)).toBeNull();
    expect(await tab.findAll()).toEqual([]);
  },
);

test("an area that was taken goes on another day too, also after a deletion that stopped half-way", async () => {
  await learnAsGuest(guest, ["hello"], ["hello"]);
  const tab = await annIsHere();
  await (await tab.find())?.yes();
  day += 1;

  await startAgain({
    deleteDatabase: async (name) => {
      await deleteDb({ storage: getRxStorageDexie(), name });
      throw new Error("the app is gone");
    },
  });
  expect(await tab.find()).toBeUndefined();
  await startAgain();

  expect(Object.keys(localStorage).filter((key) => key.startsWith(guest))).toEqual([]);
});

test("when the look before a deletion stops, it goes on at the next start, because all of it is taken", async () => {
  await learnAsGuest(guest, ["hello"], []);
  const tab = await annIsHere();
  await (await tab.find())?.yes();

  await startAgain({ openDatabase: () => Promise.reject(new Error("the app is gone")) });

  expect(await tab.find()).toBeUndefined();
  await startAgain();
  expect(Object.keys(localStorage).filter((key) => key.startsWith(guest))).toEqual([]);
  expect(tab.opened()).toEqual(["hello"]);
});

test("a look at an area waits while somebody signs in, and finds nothing that was taken meanwhile", async () => {
  await learnAsGuest(guest, ["hello"], []);
  const tab = await annIsHere();
  let look: Promise<unknown> | undefined;
  await inAreaTurn(async () => {
    look = tab.find();
    localStorage.setItem(guest + removedKey, "1");
  });
  expect(await look).toBeUndefined();
});

test("a save that a forgotten tab only removes after the yes brings no question", async () => {
  await learnAsGuest(guest, ["hello"], ["hello", "bye"]);
  const tab = await annIsHere();
  await (await tab.find())?.yes();
  const { memoryBank, close } = await openDatabase(databaseBehind(guest));
  await memoryBank.remove(["bye"]);
  await close();

  await startAgain();

  expect(Object.keys(localStorage).filter((key) => key.startsWith(guest))).toEqual([]);
  expect(tab.saved()).toHaveLength(2);
});

test("phrases of a later area whose keys a loss took are asked about, although nothing else tells of them", async () => {
  await learnAsGuest(guest, [], ["hello"]);
  const tab = await annIsHere();
  localStorage.setItem(guest + foundKey, "1");
  const question = await tab.find();
  expect(question).toMatchObject({ found: { opened: 0, saved: 1 } });

  await question?.yes();

  expect(tab.saved()).toEqual(["hello"]);
  expect(tab.storage.getItem(foundKey)).toBeNull();
  await startAgain();
  expect(localStorage.getItem(guest + foundKey)).toBeNull();
  expect(await tab.find()).toBeUndefined();
});

test("a phrase that a guest saved and never opened is asked about, and a yes brings it along", async () => {
  localStorage.setItem(guest + askedKey, "asked");
  await learnAsGuest(guest, [], ["hello"]);
  const tab = await annIsHere();
  const question = await tab.find();
  expect(question).toMatchObject({ found: { opened: 0, saved: 1 } });

  await question?.yes();

  expect(tab.saved()).toEqual(["hello"]);
  await startAgain();
  expect(Object.keys(localStorage).filter((key) => key.startsWith(guest))).toEqual([]);
});

test("nobody is asked about an area where only Start was pressed and Food was used, and its database stays closed", async () => {
  localStorage.setItem(guest + startedKey, "1");
  localStorage.setItem(guest + politeWordKey, "ka");
  localStorage.setItem(guest + foodMemoryKey, "of a guest");
  const opened: string[] = [];
  const tab = await annIsHere(undefined, (name) => {
    opened.push(name);
    return openDatabase(name);
  });
  expect(await tab.find()).toBeUndefined();
  expect(opened).toEqual([]);
});

test.each(["area-a", "area-b"])(
  "%s cannot be read, and the other is asked about",
  async (broken) => {
    await learnAsGuest("area-a:", ["hello"], []);
    await learnAsGuest("area-b:", ["bye"], []);
    const tab = await annIsHere(undefined, async (name) => {
      if (name.endsWith(broken)) throw new Error("no room");
      return openDatabase(name);
    });
    expect(await tab.find()).toMatchObject({ found: { opened: 1 } });
    expect(await tab.findAll()).toHaveLength(1);
  },
);

const answers = (prefix: string) => createMissedStore(() => storageBehind(localStorage, prefix));

test("a missed answer that this person has understood since does not come back with a yes", async () => {
  await learnAsGuest(guest, ["hello"], []);
  answers(guest).record("hello", "Yes.", false);
  answers(guest).record("bye", "See you.", false);
  const tab = await annIsHere();
  answers(mine).record("hello", "Yes.", false);
  await tab.record.note();
  answers(mine).record("hello", "Yes.", true);
  await tab.record.note();
  localStorage.removeItem(mine + missedKey);

  await (await tab.find())?.yes();
  await tab.record.note();

  expect(answers(mine).read()).toEqual([["bye", "See you."]]);
});

test("a yes waits for the database of the tab before it takes the turn that the database may need", async () => {
  await learnAsGuest(guest, ["hello"], []);
  const tab = await annIsHere(undefined, undefined, () => inAreaTurn(async () => {}));
  await (await tab.find())?.yes();
  expect(tab.opened()).toEqual(["hello"]);
});
