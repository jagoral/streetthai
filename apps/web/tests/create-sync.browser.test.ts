import { createDb, deleteDb, emptyDb } from "@streetthai/db";
import { parseTalkRecord } from "@streetthai/talk";
import { getRxStorageDexie } from "rxdb/plugins/storage-dexie";
import { afterEach, beforeEach, expect, test } from "vitest";
import { clearTestDatabases } from "../../../packages/db/tests/clear-test-databases.ts";
import { createPaymentNotes } from "../src/billing/payment-note.ts";
import { createBrowserSessionStore } from "../src/billing/session-store.ts";
import { conversationKey } from "../src/features/conversation/conversation-store.ts";
import { foodMemoryKey } from "../src/features/food/food-text.ts";
import { stallVisitKey } from "../src/features/stall/stall-visits.ts";
import { talkRecordKey } from "../src/features/talk-page/talk-record-key.ts";
import { createMissedStore } from "../src/features/answer-drill/missed-store.ts";
import { createPlaceStore } from "../src/features/topics/places.ts";
import {
  areaKey,
  createArea,
  isVouched,
  keysOf,
  ownerKey,
  offeredToKey,
  removedKey,
  vouch,
} from "../src/lib/area.ts";
import { enterArea, leaveArea, type SharedBrowser } from "../src/lib/area-owners.ts";
import { endAndHide, endedAreas } from "../src/lib/ended-area.ts";
import { holdPayment, isPaying, PaymentOpenError } from "../src/lib/payment-hold.ts";
import { holdArea } from "../src/sync/area-hold.ts";
import { MoreLearnedError } from "../src/features/account/answered-elsewhere.ts";
import { AreaLeftError, onlyInTurn, recordKey } from "../src/sync/area-record.ts";
import { copyPass } from "../src/sync/browser-sync.ts";
import { createSync } from "../src/sync/create-sync.ts";
import { claimsKey } from "../src/sync/unclaimed.ts";
import { ProgressServer } from "./progress-server.ts";

const ann = { learnerId: "id-of-ann", email: "ann", token: "token-of-ann" };
const ben = { learnerId: "id-of-ben", email: "ben", token: "token-of-ben" };
const today = "2026-12-27";
const openAll = () => window.localStorage;
const storage = getRxStorageDexie();
const openDatabase = (name: string) => createDb({ storage, name });
const open: (() => Promise<void>)[] = [];
let ids = 0;
let areas = 0;

async function clear() {
  await Promise.all(open.splice(0).map((close) => close()));
  await clearTestDatabases("streetthai");
  localStorage.clear();
}
beforeEach(clear);
afterEach(clear);

/** One load of the app, on the storage, the databases and the locks of the browser. */
async function openTab(server: ProgressServer, openOther = openDatabase) {
  const area = createArea(openAll);
  const session = createBrowserSessionStore(area.openStorage);
  const browser: SharedBrowser = {
    area,
    openAll,
    inTurn: onlyInTurn("streetthai.area"),
    newName: () => `test-${(areas += 1)}`,
    loadAnew: () => {},
  };
  const places = createPlaceStore(area.openStorage);
  const db = await openDatabase(area.databaseName());
  await Promise.all([db.memoryBank.preload(), db.entitlement.preload(), db.passDetails.preload()]);
  const line = { isThere: true };
  const sync = createSync({
    browser,
    session,
    openDb: async () => db,
    openDatabase: openOther,
    deleteDatabase: (name) => deleteDb({ storage, name }),
    emptyDatabase: (name) => emptyDb({ storage, name }),
    copyPass: (name) => copyPass(db, () => openDatabase(name)),
    openLocks: () => navigator.locks,
    fetch: async (_, { body }) => {
      if (!line.isThere) throw new TypeError("offline");
      const { version, entries, others, refused, isFull } = server.answer(
        JSON.parse(String(body)),
        today,
      );
      return Response.json({
        version,
        entries: [...entries.values()],
        others: [...others.values()],
        refused,
        isFull,
      });
    },
    sleep: () => new Promise(() => {}),
    surroundings: { onSight: () => {}, onSignal: () => {}, onTap: () => {} },
    now: () => 0,
    today: () => today,
    newId: () => `id-${(ids += 1)}`,
    onNews: places.refresh,
  });
  let isClosed = false;
  const close = async () => {
    if (!isClosed) await db.close();
    isClosed = true;
  };
  open.push(close);
  return { area, browser, session, places, db, bank: db.memoryBank, sync, line, close };
}

async function signedIn(server: ProgressServer) {
  localStorage.setItem(ownerKey, ann.learnerId);
  vouch(localStorage, ann.token);
  const tab = await openTab(server);
  tab.session.write(ann);
  return tab;
}

test("a start sends what is here and shows what another device did", async () => {
  const server = new ProgressServer();
  server.answer(
    {
      since: null,
      entries: [
        {
          kind: "phrase",
          id: "thank-you",
          isHeard: true,
          isBuilt: false,
          isStarted: false,
          openedOn: today,
          turn: 1,
        },
      ],
    },
    today,
  );
  const tab = await signedIn(server);
  tab.places.open({ id: "hello" });
  await tab.bank.save("hello", new Date(`${today}T09:00:00.000Z`));

  await tab.sync.start();

  expect(tab.places.read().opened.toSorted()).toEqual(["hello", "thank-you"]);
  expect(server.account.entries.has("phrase:hello")).toBe(true);
  expect([...server.account.entries.values()].filter(({ kind }) => kind === "save")).toHaveLength(
    1,
  );
});

test("after a sign-out the device is empty, the account has all, and the next sign-in brings it back", async () => {
  const server = new ProgressServer();
  const tab = await signedIn(server);
  await tab.sync.start();
  tab.places.open({ id: "hello" });
  await tab.bank.save("hello", new Date(`${today}T09:00:00.000Z`));

  await tab.sync.sendLast();
  await leaveArea(tab.browser, ann);
  tab.session.write(null);
  await tab.close();
  const next = await openTab(server);
  expect(next.places.read().opened).toEqual([]);
  await next.sync.start();

  const left = Object.keys(localStorage).filter((key) => key !== areaKey);
  expect(left.filter((key) => !key.startsWith(next.area.prefix()))).toEqual([offeredToKey]);
  const first = await createDb({ storage: getRxStorageDexie(), name: "streetthai" });
  expect(await first.memoryBank.documents()).toEqual([]);
  await first.close();

  next.area.openStorage().setItem(ownerKey, ann.learnerId);
  vouch(next.area.openStorage(), ann.token);
  next.session.write(ann);
  await expect.poll(() => next.places.read().opened).toEqual(["hello"]);
  expect(next.bank.phrases()?.map(({ id }) => id)).toEqual(["hello"]);
});

test("after a sign-out without a signal nothing is deleted, and it is sent when the same person is back", async () => {
  const server = new ProgressServer();
  const tab = await signedIn(server);
  await tab.sync.start();
  tab.line.isThere = false;
  tab.places.open({ id: "hello" });
  await tab.sync.sendLast();
  await leaveArea(tab.browser, ann);
  tab.session.write(null);
  await tab.close();

  const next = await openTab(server);
  await next.sync.start();
  expect(localStorage.getItem(ownerKey)).toBe(ann.learnerId);
  expect(server.account.entries.has("phrase:hello")).toBe(false);
  await next.close();

  localStorage.setItem(areaKey, "");
  const back = await signedIn(server);
  await back.sync.start();
  expect(back.places.read().opened).toEqual(["hello"]);
  expect(server.account.entries.has("phrase:hello")).toBe(true);
});

test("an area that another tab still holds stays, although all of it was sent", async () => {
  const server = new ProgressServer();
  const tab = await signedIn(server);
  tab.places.open({ id: "hello" });
  await tab.sync.start();
  const hold = Promise.withResolvers<void>();
  const isHeld = Promise.withResolvers<void>();
  void navigator.locks.request("streetthai.in-area:", { mode: "shared" }, () => {
    isHeld.resolve();
    return hold.promise;
  });
  await isHeld.promise;
  await leaveArea(tab.browser, ann);
  tab.session.write(null);
  await tab.close();

  const next = await openTab(server);
  await next.sync.start();
  expect(localStorage.getItem(ownerKey)).toBe(ann.learnerId);
  hold.resolve();
});

test("the app takes the lock that the deletion asks for", async () => {
  localStorage.setItem(ownerKey, ann.learnerId);
  const locks: string[] = [];
  holdArea(window, createArea(openAll), () => ({
    request: async (name: string) => void locks.push(name),
  }));
  expect(locks).toEqual(["streetthai.in-area:"]);
});

test("after a loss of localStorage the phrases that are left are asked about before anything is sent", async () => {
  const server = new ProgressServer();
  const before = await signedIn(server);
  await before.bank.save("hello", new Date(`${today}T09:00:00.000Z`));
  await before.close();
  localStorage.clear();

  const tab = await openTab(server);
  await enterArea(tab.browser, tab.session, ann);
  await tab.sync.start();
  await tab.sync.sendLast();
  expect(server.asked).toEqual([]);
  expect(await tab.sync.findUnclaimed()).toMatchObject({ found: { saved: 1, phrases: ["hello"] } });
});

/** Ann learned `hello` here, and her session ended by itself. She or somebody else goes on: `thank-you`, and a save. */
async function learnedAfterTheEnd(server: ProgressServer) {
  const tab = await signedIn(server);
  tab.places.open({ id: "hello" });
  await tab.sync.start();
  tab.session.write(null);
  tab.places.open({ id: "thank-you" });
  await tab.bank.save("thank-you", new Date(`${today}T10:00:00.000Z`));
  return tab;
}

const annAgain = { ...ann, token: "the next token of ann" };
const heldBy = (server: ProgressServer) =>
  [...server.account.entries.values()]
    .flatMap((entry) => (entry.kind === "phrase" ? entry.id : []))
    .toSorted();

test("after a session has ended learning goes on, and nothing of it is sent before a yes", async () => {
  const server = new ProgressServer();
  const tab = await learnedAfterTheEnd(server);
  expect(tab.places.read().opened, "nobody is locked out").toEqual(["hello", "thank-you"]);
  tab.session.write(annAgain);
  await tab.sync.sendLast();
  await tab.sync.start();
  expect(heldBy(server)).toEqual(["hello"]);

  const question = await tab.sync.findUnclaimed();
  expect(question).toMatchObject({ found: { opened: 1, saved: 1 } });
  expect(await tab.sync.findUnclaimed(), "it comes again").toMatchObject({ found: { saved: 1 } });
  await question?.yes();
  await tab.sync.start();
  expect(heldBy(server)).toEqual(["hello", "thank-you"]);
  expect(await tab.sync.findUnclaimed()).toBeUndefined();
});

test.each(["yes", "no"] as const)(
  "a %s is refused when another tab has learned something since the question, and the next question names it",
  async (answer) => {
    const server = new ProgressServer();
    const tab = await learnedAfterTheEnd(server);
    tab.session.write(annAgain);
    const question = await tab.sync.findUnclaimed();
    createPlaceStore(tab.area.openStorage).open({ id: "sorry" });

    await expect(question?.[answer]()).rejects.toThrow(MoreLearnedError);
    expect(isVouched(tab.area.openStorage(), annAgain.token)).toBe(false);
    expect(localStorage.getItem(areaKey) ?? "").toBe(tab.area.prefix());
    const next = await tab.sync.findUnclaimed();
    expect(next?.found.phrases.toSorted()).toEqual(["sorry", "thank-you"]);
    await next?.yes();
    await tab.sync.sendLast();
    expect(heldBy(server)).toEqual(["hello", "sorry", "thank-you"]);
  },
);

test("a yes says that it did not work when another tab leaves the area in that moment", async () => {
  const tab = await learnedAfterTheEnd(new ProgressServer());
  tab.session.write(annAgain);
  const question = await tab.sync.findUnclaimed();
  const beforeTheLook = holdSaves();
  await beforeTheLook.isHeld;
  const answer = question?.yes().then(
    () => "added",
    (error: unknown) => error,
  );
  await expect.poll(async () => (await navigator.locks.query()).pending?.length).toBe(1);
  const beforeTheNote = holdSaves();
  await beforeTheLook.free();
  await expect.poll(() => isVouched(tab.area.openStorage(), annAgain.token)).toBe(true);
  localStorage.setItem(areaKey, "area-of-another-tab:");
  await beforeTheNote.free();
  expect(await answer).toBeInstanceOf(AreaLeftError);
});

/** Holds the turns of Save, as a tap in another tab does. */
function holdSaves() {
  const isFree = Promise.withResolvers<void>();
  const isHeld = Promise.withResolvers<void>();
  const turn = navigator.locks.request("streetthai.saved", () => {
    isHeld.resolve();
    return isFree.promise;
  });
  const free = async () => {
    isFree.resolve();
    await turn;
  };
  open.push(free);
  return { isHeld: isHeld.promise, free };
}

test("a no keeps what was known, and only what is new stays apart, for whoever learned it", async () => {
  const server = new ProgressServer();
  const tab = await learnedAfterTheEnd(server);
  tab.session.write(annAgain);
  const at = new Date(`${today}T10:00:00.000Z`);
  const expiresAt = new Date(at.getTime() + 60 * 86_400_000);
  const pass = { phase: "paid", endsAt: expiresAt, isCancelled: true } as const;
  await tab.db.reconcileEntitlement(
    { status: "subscription", expiresAt, passEndedAt: null, checkedAt: at, freeDays: 0, pass },
    at,
  );
  await (await tab.sync.findUnclaimed())?.no();
  await tab.close();

  const after = await openTab(server);
  expect(after.db.readOfflineEntitlement(at).hasPaidAccess, "the Pass comes along").toBe(true);
  expect(after.db.entitlementCache(), "with its details").toMatchObject({ pass, freeDays: 0 });
  await after.sync.start();
  expect(after.session.read()).toEqual(annAgain);
  expect(after.places.read().opened).toEqual(["hello"]);
  expect(after.bank.phrases()).toEqual([]);
  expect(heldBy(server)).toEqual(["hello"]);
  expect(await after.sync.findUnclaimed(), "she has answered").toBeUndefined();
  expect(await after.sync.findAllUnclaimed()).toMatchObject([{ found: { opened: 1, saved: 1 } }]);

  await leaveArea(after.browser, annAgain);
  await after.close();
  const last = await openTab(new ProgressServer());
  expect(last.db.entitlementCache(), "no Pass of hers for the next person").toBeUndefined();
  expect(last.db.passDetails.size).toBe(0);
  last.area.openStorage().setItem(ownerKey, ben.learnerId);
  vouch(last.area.openStorage(), ben.token);
  last.session.write(ben);
  const question = await last.sync.findUnclaimed();
  expect(question, "only the new phrase").toMatchObject({ found: { opened: 1, saved: 1 } });
  await question?.yes();
  await last.sync.start();
  expect(last.places.read().opened).toEqual(["thank-you"]);
  expect(last.bank.phrases()?.map(({ id }) => id)).toEqual(["thank-you"]);
  expect(await last.sync.findAllUnclaimed()).toEqual([]);
});

test("who comes back and finds nothing new is asked nothing", async () => {
  const server = new ProgressServer();
  const tab = await signedIn(server);
  tab.places.open({ id: "hello" });
  await tab.sync.start();
  tab.session.write(null);
  tab.session.write(annAgain);
  expect(await tab.sync.findUnclaimed()).toBeUndefined();
  tab.places.open({ id: "thank-you" });
  await tab.sync.sendLast();
  expect(heldBy(server)).toEqual(["hello", "thank-you"]);
});

test("what lies here from a release that did not note who learned is asked about, and stays on the screen", async () => {
  localStorage.setItem(ownerKey, ann.learnerId);
  const server = new ProgressServer();
  const tab = await openTab(server);
  tab.session.write(ann);
  tab.places.open({ id: "hello" });
  await tab.sync.start();
  expect(heldBy(server)).toEqual([]);
  expect(tab.places.read().opened).toEqual(["hello"]);
  expect(await tab.sync.findUnclaimed()).toMatchObject({ found: { opened: 1, saved: 0 } });
});

test("what lies here from a release that kept no record is offered to its owner, and to nobody else", async () => {
  localStorage.setItem(ownerKey, ann.learnerId);
  const before = await openTab(new ProgressServer());
  before.places.open({ id: "hello" });
  await enterArea(before.browser, before.session, ben);
  await before.close();

  const bens = await openTab(new ProgressServer());
  expect(await bens.sync.findUnclaimed()).toBeUndefined();
  expect(await bens.sync.findAllUnclaimed()).toEqual([]);
  await leaveArea(bens.browser, ben);
  bens.session.write(null);
  await enterArea(bens.browser, bens.session, ann);
  await bens.close();

  const anns = await openTab(new ProgressServer());
  expect(await anns.sync.findUnclaimed()).toMatchObject({ found: { phrases: ["hello"] } });
});

test("somebody who only took a save away from the owner leaves no area behind", async () => {
  const tab = await signedIn(new ProgressServer());
  await tab.bank.save("hello", new Date(`${today}T10:00:00.000Z`));
  await tab.sync.start();
  tab.session.write(null);
  await tab.bank.remove(["hello"]);
  await enterArea(tab.browser, tab.session, ben);
  await tab.close();

  const bens = await openTab(new ProgressServer());
  expect(await bens.sync.findUnclaimed()).toBeUndefined();
  const areasWithRecord = Object.keys(localStorage).filter((key) => key.endsWith(recordKey));
  const ofNobody = areasWithRecord
    .map((key) => key.slice(0, -recordKey.length))
    .filter((prefix) => prefix !== bens.area.prefix())
    .filter((prefix) => localStorage.getItem(prefix + ownerKey) === null)
    .filter((prefix) => localStorage.getItem(prefix + removedKey) === null);
  expect(ofNobody).toEqual([]);
});

test("the question names a removal, because a yes carries it into the account", async () => {
  const server = new ProgressServer();
  const tab = await signedIn(server);
  await tab.bank.save("hello", new Date(`${today}T10:00:00.000Z`));
  await tab.sync.start();
  tab.session.write(null);
  await tab.bank.remove(["hello"]);
  tab.session.write(annAgain);
  expect(await tab.sync.findUnclaimed()).toMatchObject({
    found: { phrases: [], isAnythingRemoved: true },
  });
});

test("missed answers of somebody else are asked about too, although no phrase is new", async () => {
  const server = new ProgressServer();
  const tab = await signedIn(server);
  tab.places.open({ id: "hello" });
  await tab.sync.start();
  tab.session.write(null);
  createMissedStore(tab.area.openStorage).record("hello", "Hello", false);
  tab.session.write(annAgain);
  await tab.sync.sendLast();
  expect([...server.account.entries.keys()].join()).not.toContain("misheard");
  expect(await tab.sync.findUnclaimed()).toMatchObject({
    found: { opened: 0, saved: 0 },
  });
});

test("the first person who signs in is asked about what was learned before, by name", async () => {
  const server = new ProgressServer();
  const tab = await openTab(server);
  tab.places.open({ id: "hello" });
  await enterArea(tab.browser, tab.session, ann);
  await tab.sync.start();
  expect(heldBy(server)).toEqual([]);
  const question = await tab.sync.findUnclaimed();
  expect(question).toMatchObject({ found: { opened: 1, saved: 0, phrases: ["hello"] } });

  await question?.no();
  await tab.close();
  const after = await openTab(server);
  expect(after.places.read().opened).toEqual([]);
  expect(await after.sync.findUnclaimed(), "she has answered").toBeUndefined();
  expect(await after.sync.findAllUnclaimed(), "a wrong no can be undone").toHaveLength(1);
});

test("a no is refused when another tab has said yes", async () => {
  const server = new ProgressServer();
  const tab = await learnedAfterTheEnd(server);
  tab.session.write(annAgain);
  const [one, two] = [await tab.sync.findUnclaimed(), await tab.sync.findUnclaimed()];
  await one?.yes();
  await expect(two?.no()).rejects.toThrow("another tab has said yes");
  expect(tab.places.read().opened).toEqual(["hello", "thank-you"]);
});

test.each(["yes", "no"] as const)(
  "closed or without a signal while it is open, the question comes back the same, and then %s still works",
  async (answer) => {
    const server = new ProgressServer();
    const first = await openTab(server);
    first.places.open({ id: "hello" });
    await first.bank.save("hello", new Date(`${today}T09:00:00.000Z`));
    await enterArea(first.browser, first.session, ann);
    await first.sync.start();
    const before = await first.sync.findUnclaimed();
    await first.close();

    const next = await openTab(server);
    next.line.isThere = false;
    await next.sync.start();
    const again = await next.sync.findUnclaimed();
    expect(again?.found).toEqual(before?.found);
    expect(next.bank.phrases()).toHaveLength(1);
    await again?.[answer]();
    await next.close();

    const last = await openTab(server);
    await last.sync.start();
    expect(heldBy(server)).toEqual(answer === "yes" ? ["hello"] : []);
    expect(last.places.read().opened).toEqual(answer === "yes" ? ["hello"] : []);
    expect(await last.sync.findAllUnclaimed(), "after a no Settings still has it").toHaveLength(
      answer === "yes" ? 0 : 1,
    );
  },
);

test.each([1, 2])(
  "a no that stops at step %i loses nothing, and nobody else is asked about what the owner knew",
  async (step) => {
    const server = new ProgressServer();
    const before = await learnedAfterTheEnd(server);
    await before.close();
    let count = 0;
    const tab = await openTab(server, async (name) => {
      count += 1;
      if (count === step) throw new Error("the app is gone");
      return openDatabase(name);
    });
    tab.session.write(annAgain);
    await expect((await tab.sync.findUnclaimed())?.no()).rejects.toThrow("the app is gone");
    expect(await tab.sync.findUnclaimed(), "it is asked again").toMatchObject({
      found: { phrases: ["thank-you"] },
    });
    expect(tab.places.read().opened).toEqual(["hello", "thank-you"]);

    await leaveArea(tab.browser, annAgain);
    tab.session.write(null);
    await tab.close();
    const bens = await openTab(new ProgressServer());
    await enterArea(bens.browser, bens.session, { ...ann, learnerId: "ben", token: "of ben" });
    const offered = (await bens.sync.findAllUnclaimed()).flatMap(({ found }) => found.phrases);
    expect(offered).not.toContain("hello");
  },
);

test("while a payment is open in another tab a no waits, because it would load that tab anew", async () => {
  const server = new ProgressServer();
  const tab = await learnedAfterTheEnd(server);
  tab.session.write(annAgain);
  const question = await tab.sync.findUnclaimed();
  const endPayment = holdPayment();
  await expect(question?.no()).rejects.toThrow(PaymentOpenError);
  expect(localStorage.getItem(areaKey) ?? "").toBe("");
  expect(tab.session.read()).toEqual(annAgain);
  endPayment();
  await expect.poll(() => isPaying()).toBe(false);
  await question?.no();
  expect(localStorage.getItem(areaKey)).not.toBe("");
});

test("where the saved phrases cannot be read, the sign-in works, what was opened stays, and nothing is sent", async () => {
  const server = new ProgressServer();
  const tab = await openTab(server);
  tab.places.open({ id: "hello" });
  await tab.db.close();
  await enterArea(tab.browser, tab.session, ann);
  await tab.sync.start();
  await tab.sync.sendLast();
  await expect(tab.sync.findUnclaimed()).rejects.toThrow("closed");
  expect(tab.session.read()).toEqual(ann);
  expect(tab.places.read().opened).toEqual(["hello"]);
  expect(server.asked).toEqual([]);
});

test("the question waits for a save that another tab has begun, so that it is not missed", async () => {
  const server = new ProgressServer();
  const tab = await openTab(server);
  const mayWrite = Promise.withResolvers<void>();
  const saving = onlyInTurn("streetthai.saved")(async () => {
    await mayWrite.promise;
    await tab.bank.save("hello", new Date(`${today}T09:00:00.000Z`));
  });
  await enterArea(tab.browser, tab.session, ann);
  const finding = tab.sync.findUnclaimed();
  mayWrite.resolve();
  await saving;
  expect(await finding).toMatchObject({ found: { saved: 1, phrases: ["hello"] } });
});

test("the note of a payment outlives a sign-out with the deletion of the area, a no, and a removal", async () => {
  const server = new ProgressServer();
  const notedAt = new Date(`${today}T10:00:00.000Z`);
  const notes = createPaymentNotes(openAll);
  const isNoted = () => notes.read(ann.learnerId, notedAt)?.isPaid;
  notes.write({ learnerId: ann.learnerId, previousExpiresAt: null, notedAt, isPaid: true });

  const first = await signedIn(server);
  first.places.open({ id: "hello" });
  await first.sync.start();
  await leaveArea(first.browser, ann);
  await first.close();
  const guest = await openTab(server);
  await guest.sync.start();
  expect(localStorage.getItem("streetthai.places.v2"), "the area is deleted").toBeNull();
  expect(isNoted(), "after the sign-out").toBe(true);

  guest.places.open({ id: "thank-you" });
  await enterArea(guest.browser, guest.session, annAgain);
  await (await guest.sync.findUnclaimed())?.no();
  await guest.close();
  const back = await openTab(server);
  await back.sync.start();
  expect(isNoted(), "after the no").toBe(true);

  back.session.write(null);
  await back.sync.left.remove(back.browser.area.prefix());
  await back.close();
  const last = await openTab(server);
  await last.sync.start();
  expect(isNoted(), "after the removal").toBe(true);
  expect(server.asked.join()).not.toContain("streetthai.payment");
});

/** What Ann learned after the last exchange is only here when her session ends. */
async function endedWithSomethingUnsent(server: ProgressServer) {
  const tab = await signedIn(server);
  tab.places.open({ id: "hello" });
  await tab.sync.start();
  tab.line.isThere = false;
  tab.places.open({ id: "thank-you" });
  await tab.bank.save("thank-you", new Date(`${today}T10:00:00.000Z`));
  await endAndHide(tab.browser, tab.session, ann.token, tab.sync.noteLast);
  await tab.close();
  return openTab(server);
}

test("what was not sent before a session ended waits unseen, and is sent after the sign-in without a question", async () => {
  const server = new ProgressServer();
  const empty = await endedWithSomethingUnsent(server);
  await empty.sync.start();
  expect(empty.places.read().opened).toEqual([]);
  expect(await empty.bank.documents()).toEqual([]);
  expect([...server.account.entries.keys()]).not.toContain("phrase:thank-you");
  await enterArea(empty.browser, empty.session, annAgain);
  await empty.close();

  const back = await openTab(server);
  expect(await back.sync.findUnclaimed()).toBeUndefined();
  await back.sync.start();
  expect(back.places.read().opened).toEqual(["hello", "thank-you"]);
  expect([...server.account.entries.keys()]).toContain("phrase:thank-you");
});

test("the phrases of an ended session stay on the device also when all were sent, until somebody removes them", async () => {
  const server = new ProgressServer();
  const tab = await signedIn(server);
  tab.places.open({ id: "hello" });
  await tab.sync.start();
  await endAndHide(tab.browser, tab.session, ann.token, tab.sync.noteLast);
  await tab.close();
  const guest = await openTab(server);
  await guest.sync.start();
  expect(endedAreas(openAll())).toEqual([""]);
  expect(await guest.sync.left.isAllSent("")).toBe(true);

  await guest.sync.left.remove("");
  await guest.sync.start();
  await guest.close();
  const after = await openTab(server);
  await after.sync.start();
  expect(Object.keys(localStorage).join()).not.toContain("hello");
  expect(localStorage.getItem("streetthai.places.v2")).toBeNull();
});

test("before a removal Settings knows that something hidden was not sent", async () => {
  const guest = await endedWithSomethingUnsent(new ProgressServer());
  expect(await guest.sync.left.isAllSent("")).toBe(false);
});

test.each([
  ["yes", "Guest"],
  ["no", undefined],
] as const)(
  "a name that was entered before the sign-in is asked about, and after a %s it is %s",
  async (answer, left) => {
    const guest = await openTab(new ProgressServer());
    guest.area.openStorage().setItem(conversationKey, JSON.stringify({ name: "Guest" }));
    await enterArea(guest.browser, guest.session, ben);
    const question = await guest.sync.findUnclaimed();
    expect(question?.found).toMatchObject({ phrases: [], isOnlyAboutThem: true });
    await question?.[answer]();
    await guest.close();

    const bens = await openTab(new ProgressServer());
    const kept = JSON.parse(bens.area.openStorage().getItem(conversationKey) ?? "{}");
    expect(kept.name).toBe(left);
    expect(await bens.sync.findUnclaimed(), "it is asked once").toBeUndefined();
  },
);

const stallVisit = JSON.stringify({ visits: 1, drink: "an iced tea", baht: 40, said: [] });
const talkRecord = JSON.stringify(parseTalkRecord(null));

test.each([
  ["at the drinks stall", stallVisitKey, stallVisit],
  ["on the street", talkRecordKey, talkRecord],
])("a talk %s alone is asked about too, and after a no nobody sees it", async (_, key, talk) => {
  const guest = await openTab(new ProgressServer());
  guest.area.openStorage().setItem(key, talk);
  await enterArea(guest.browser, guest.session, ben);
  const question = await guest.sync.findUnclaimed();
  expect(question?.found).toMatchObject({ phrases: [], isOnlyAboutThem: true });
  await question?.no();
  await guest.close();
  const bens = await openTab(new ProgressServer());
  expect(bens.area.openStorage().getItem(key)).toBeNull();
  expect(await bens.sync.findAllUnclaimed()).toEqual([]);
});

test("food choices alone are not asked about, and whoever signs in there first goes on with them", async () => {
  const guest = await openTab(new ProgressServer());
  guest.area.openStorage().setItem(foodMemoryKey, "of a guest");
  await enterArea(guest.browser, guest.session, ben);
  expect(await guest.sync.findUnclaimed()).toBeUndefined();
  expect(guest.area.openStorage().getItem(foodMemoryKey)).toBe("of a guest");
  await leaveArea(guest.browser, ben);
  await guest.close();
  const next = await openTab(new ProgressServer());
  expect(next.area.openStorage().getItem(foodMemoryKey), "after the sign-out").toBeNull();
});

test.each([
  ["yes", "of a guest"],
  ["no", null],
] as const)("after a %s to the phrases of a guest, Food holds %s", async (answer, left) => {
  const guest = await openTab(new ProgressServer());
  guest.area.openStorage().setItem(foodMemoryKey, "of a guest");
  guest.places.open({ id: "hello" });
  await enterArea(guest.browser, guest.session, ben);
  await (await guest.sync.findUnclaimed())?.[answer]();
  await guest.close();
  const bens = await openTab(new ProgressServer());
  expect(bens.area.openStorage().getItem(foodMemoryKey)).toBe(left);
});

test("the question about phrases says when a name comes along, before a sign-in and in Settings after a no", async () => {
  const guest = await openTab(new ProgressServer());
  guest.area.openStorage().setItem(conversationKey, JSON.stringify({ name: "Guest" }));
  guest.places.open({ id: "hello" });
  await enterArea(guest.browser, guest.session, ben);
  const question = await guest.sync.findUnclaimed();
  expect(question?.found).toMatchObject({ opened: 1, hasNameToo: true });
  await question?.no();
  await guest.close();
  const bens = await openTab(new ProgressServer());
  const [offered] = await bens.sync.findAllUnclaimed();
  expect(offered?.found).toMatchObject({ opened: 1, hasNameToo: true });
  bens.area.openStorage().setItem(conversationKey, JSON.stringify({ name: "Ben" }));
  const [again] = await bens.sync.findAllUnclaimed();
  expect(again?.found, "Ben has a name of his own here").not.toHaveProperty("hasNameToo");
});

test.each([
  ["at the drinks stall", stallVisitKey, stallVisit],
  ["on the street", talkRecordKey, talkRecord],
])(
  "the question about phrases says when a talk %s comes along, and a yes brings it",
  async (_, key, talk) => {
    const guest = await openTab(new ProgressServer());
    guest.area.openStorage().setItem(key, talk);
    guest.places.open({ id: "hello" });
    await enterArea(guest.browser, guest.session, ben);
    const question = await guest.sync.findUnclaimed();
    expect(question?.found).toMatchObject({ opened: 1, hasNameToo: true });
    await question?.no();
    await guest.close();
    const bens = await openTab(new ProgressServer());
    const [offered] = await bens.sync.findAllUnclaimed();
    expect(offered?.found).toMatchObject({ opened: 1, hasNameToo: true });
    await offered?.yes();
    expect(bens.area.openStorage().getItem(key)).toBe(talk);
  },
);

test("a yes that stops half-way is finished by the next one, and nobody else is asked meanwhile", async () => {
  const guest = await openTab(new ProgressServer());
  await guest.bank.save("hello", new Date(`${today}T10:00:00.000Z`));
  guest.places.open({ id: "hello" });
  guest.area.openStorage().setItem(conversationKey, JSON.stringify({ name: "Guest" }));
  guest.area.openStorage().setItem(foodMemoryKey, "of a guest");
  await enterArea(guest.browser, guest.session, ben);
  await (await guest.sync.findUnclaimed())?.no();
  await guest.close();
  const bens = await openTab(new ProgressServer());
  const [offered] = await bens.sync.findAllUnclaimed();
  const refused = keysOf(localStorage).find((key) => key.endsWith(claimsKey)) ?? "";
  const prefix = refused.slice(0, -claimsKey.length);
  const change = bens.db.memoryBank.change;
  bens.db.memoryBank.change = () => Promise.reject(new Error("the disk is full"));
  await expect(offered?.yes()).rejects.toThrow("the disk is full");
  expect(localStorage.getItem(prefix + offeredToKey)).toBe(ben.learnerId);
  bens.db.memoryBank.change = change;
  const left = JSON.parse(bens.area.openStorage().getItem(conversationKey) ?? "{}");
  expect(left.name, "no later question would name it").toBe("Guest");
  expect(bens.area.openStorage().getItem(foodMemoryKey)).toBe("of a guest");
  await offered?.yes();
  expect((await bens.bank.documents()).map(({ id }) => id)).toEqual(["hello"]);
  expect(await bens.sync.findAllUnclaimed()).toEqual([]);
});

test("a no after a yes that failed lets the next person be asked", async () => {
  const guest = await openTab(new ProgressServer());
  guest.places.open({ id: "hello" });
  await enterArea(guest.browser, guest.session, ben);
  await (await guest.sync.findUnclaimed())?.no();
  await guest.close();
  const bens = await openTab(new ProgressServer());
  const [offered] = await bens.sync.findAllUnclaimed();
  bens.db.memoryBank.change = () => Promise.reject(new Error("the disk is full"));
  await expect(offered?.yes()).rejects.toThrow("the disk is full");
  await offered?.no();
  await leaveArea(bens.browser, ben);
  bens.session.write(null);
  await bens.close();
  const next = await openTab(new ProgressServer());
  await enterArea(next.browser, next.session, ann);
  await next.close();
  const anns = await openTab(new ProgressServer());
  expect((await anns.sync.findUnclaimed())?.found.phrases).toEqual(["hello"]);
});

test("a sign-out knows whether the account holds everything", async () => {
  const server = new ProgressServer();
  const tab = await openTab(server);
  await enterArea(tab.browser, tab.session, ann);
  expect(await tab.sync.findUnclaimed()).toBeUndefined();
  tab.places.open({ id: "hello" });
  expect(await tab.sync.sendLast()).toBe(true);
  tab.places.open({ id: "sorry" });
  tab.line.isThere = false;
  expect(await tab.sync.sendLast()).toBe(false);
});

test("a no is refused when somebody opens a payment while it is carried out", async () => {
  const server = new ProgressServer();
  const tab = await learnedAfterTheEnd(server);
  await tab.close();
  const pays: (() => void)[] = [];
  const back = await openTab(server, async (name) => {
    pays.push(holdPayment());
    return openDatabase(name);
  });
  back.session.write(annAgain);
  const question = await back.sync.findUnclaimed();
  expect(question).toBeDefined();
  const pointer = localStorage.getItem(areaKey);

  await expect(question?.no()).rejects.toThrow(PaymentOpenError);
  expect(pays.length).toBeGreaterThan(0);
  for (const end of pays) end();
  expect(localStorage.getItem(areaKey)).toBe(pointer);
  expect(back.places.read().opened).toEqual(["hello", "thank-you"]);
});
