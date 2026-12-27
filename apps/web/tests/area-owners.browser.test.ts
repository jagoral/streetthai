import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createDb } from "@streetthai/db";
import { getRxStorageDexie } from "rxdb/plugins/storage-dexie";
import { clearTestDatabases } from "../../../packages/db/tests/clear-test-databases.ts";
import { createHttpBillingApiClient } from "../src/billing/api-client.ts";
import { createBrowserSessionStore } from "../src/billing/session-store.ts";
import { politeMark } from "../src/components/device-marks.tsx";
import { createDbConnection } from "../src/db/use-street-thai-db.ts";
import { wordlessScript } from "../src/features/landing/landing-marks.tsx";
import { createSavedStore } from "../src/features/saved/saved-store.ts";
import { signOut } from "../src/features/settings/account-screen.tsx";
import { createPlaceStore } from "../src/features/topics/places.ts";
import {
  createArea,
  endForeignSession,
  followArea,
  leftFound,
  nameOwner,
  noteStorage,
  notLooked,
  storageBehind,
  storageKey,
  StorageLostError,
  unsureKey,
  whileKept,
} from "../src/lib/area.ts";
import {
  enterArea,
  leaveArea,
  leaveEndedArea,
  partFromUnsure,
  removeLeftProgress,
} from "../src/lib/area-owners.ts";
import { inTurnAcrossTabs } from "../src/lib/in-turn.ts";
import { holdArea } from "../src/sync/area-hold.ts";
import {
  createLook,
  findLaterAreas,
  lookForLeft,
  lookIntoFirst,
  partBeforeUse,
} from "../src/sync/older-saves.ts";

const clock = {
  now: () => new Date("2026-12-27T09:00:00.000Z"),
  sleep: () => new Promise<void>(() => {}),
};
const openAll = () => window.localStorage;
const inSavedTurn = inTurnAcrossTabs("area-owners-test-saved");
const nameOfStorage = () => Object.keys(localStorage).filter((key) => key.startsWith(storageKey));
let names = 0;
const open: (() => Promise<void>)[] = [];

/** The app without areas, with owners of areas but no exchange, and with both. */
type Release = "before" | "first" | "second";

/** The app as one load of a tab builds it, on the real storage and database of the browser. */
function openTab(release: Release = "second", { isUnreadable = false, hasNoRoom = false } = {}) {
  const loads: string[] = [];
  const asked: string[] = [];
  let toClose: (() => Promise<void>) | undefined;
  const { promise: hasLoaded, resolve: load } = Promise.withResolvers<void>();
  const loadAnew = (address = "here") => {
    loads.push(address);
    load();
  };
  if (release !== "before") noteStorage(openAll, () => `storage-${(names += 1)}`);
  const area = createArea(openAll, loadAnew);
  const session = createBrowserSessionStore(area.openStorage);
  const browser = {
    area,
    openAll,
    inTurn: inTurnAcrossTabs("area-owners-test"),
    newName: () => `test-${(names += 1)}`,
    loadAnew,
  };
  const connection = createDbConnection({
    loadStorage: async () => getRxStorageDexie(),
    get name() {
      return area.databaseName();
    },
    openStorage: area.openStorage,
    async onOpen({ memoryBank, close: closeDatabase }) {
      toClose = closeDatabase;
      if (isUnreadable) throw new Error("no room");
      const mayUse = await lookForLeft(
        area,
        hasNoRoom ? { documents: () => Promise.reject(new Error("no room")) } : memoryBank,
        inSavedTurn,
        clock.sleep,
      );
      if (release === "second") await partBeforeUse(browser);
      return mayUse;
    },
    sleep: clock.sleep,
  });
  const second = {
    sendLast: async () => {},
    lookForLeft: createLook(connection, clock.sleep),
  };
  const billingApi = createHttpBillingApiClient({
    session,
    sharedBrowser:
      release === "before" ? undefined : { ...browser, ...(release === "second" && second) },
    fetch: async (url, init) => {
      asked.push(url);
      const { email = "" } = JSON.parse(String(init?.body ?? "{}"));
      if (email !== "") lastEmail = email;
      return Response.json(
        { learnerId: `id-of-${lastEmail}`, email: lastEmail },
        { headers: { "set-auth-token": `token-of-${lastEmail}` } },
      );
    },
  });
  if (release !== "before") nameOwner(area, session.read()?.learnerId);
  const saved = createSavedStore({
    connection,
    clock,
    openStorage: area.openStorage,
    inTurn: whileKept(area, inSavedTurn),
  });
  const places = createPlaceStore(area.openStorage);
  let isClosed = false;
  const close = async () => {
    if (isClosed) return;
    isClosed = true;
    await toClose?.();
  };
  open.push(close);
  return {
    loads,
    asked,
    area,
    browser,
    connection,
    session,
    saved,
    places,
    close,
    learner: connection.learner,
    /** Resolves also when the tab only waits to load anew. */
    signIn: async (email: string) => {
      await Promise.race([billingApi.verifyEmailOtp(email, "123456"), hasLoaded]);
    },
    signOut: async () => signOut(billingApi, (await connection.open()).db, clock),
    seen: async () => {
      await saved.load();
      return {
        voice: connection.learner.read().voice,
        opened: places.read().opened,
        saved: saved.read().phrases.map(({ id }) => id),
        ...paintedFirst(),
      };
    },
  };
}
let lastEmail = "";

/** The storage of a browser that blocks it for this site. */
function openBlocked(): Storage {
  throw new DOMException("blocked", "SecurityError");
}

/** What the scripts of a page decide before anything is painted. */
function paintedFirst() {
  const { dataset } = document.documentElement;
  delete dataset["polite"];
  new Function(politeMark)();
  const isKa = dataset["polite"] === "ka";
  delete dataset["polite"];
  const opened: string[] = [];
  new Function("location", wordlessScript)({ replace: (address: string) => opened.push(address) });
  return { isKa, goesToLanding: opened.length > 0 };
}

const nobody = { voice: undefined, opened: [], saved: [], isKa: false, goesToLanding: true };
const ann = {
  voice: "female",
  opened: ["hello"],
  saved: ["hello"],
  isKa: true,
  goesToLanding: false,
};
const ben = { voice: "male", opened: ["bye"], saved: ["bye"], isKa: false, goesToLanding: false };

async function annLearns(tab: ReturnType<typeof openTab>) {
  tab.learner.choose("female");
  tab.places.open({ id: "hello" });
  await tab.saved.save("hello");
}

beforeEach(async () => {
  localStorage.clear();
  await clearTestDatabases("streetthai");
});

afterEach(async () => {
  for (const close of open.splice(0)) await close();
  localStorage.clear();
  await clearTestDatabases("streetthai");
});

test("two people, one after the other, each find their own places, saved phrases and polite word", async () => {
  const first = openTab();
  await annLearns(first);
  await first.signIn("ann");
  expect(first.loads).toEqual([]);
  expect(await first.seen()).toEqual(ann);
  await first.signOut();
  expect(first.loads).toEqual(["/"]);
  expect(first.asked).toContain("/api/v1/auth/sign-out");
  await first.close();

  const second = openTab();
  expect(await second.seen()).toEqual(nobody);
  expect(second.session.read()).toBeNull();
  second.learner.choose("male");
  await second.signIn("ben");
  expect(second.loads).toEqual([]);
  second.places.open({ id: "bye" });
  await second.saved.save("bye");
  expect(await second.seen()).toEqual(ben);
  await second.signOut();
  await second.close();

  const third = openTab();
  await third.signIn("ann");
  expect(third.loads).toEqual(["here"]);
  await third.close();
  const annAgain = openTab();
  expect(await annAgain.seen()).toEqual(ann);
  expect(annAgain.session.read()?.email).toBe("ann");
  await annAgain.signOut();
  await annAgain.close();

  const fifth = openTab();
  await fifth.signIn("ben");
  await fifth.close();
  expect(await openTab().seen()).toEqual(ben);
});

test("what somebody learns after a sign-out stays apart when another person signs in", async () => {
  const first = openTab();
  await first.signIn("ann");
  await first.signOut();
  await first.close();
  const guest = openTab();
  await annLearns(guest);

  await guest.signIn("ben");

  expect(guest.loads).toEqual(["here"]);
  expect(guest.session.read()).toBeNull();
  expect(await guest.seen()).toMatchObject({ saved: ["hello"] });
  await guest.close();
  const next = openTab();
  expect(await next.seen()).toEqual(nobody);
  expect(next.session.read()?.email).toBe("ben");
});

test("another person does not get the area of somebody whose session has ended", async () => {
  const first = openTab();
  await annLearns(first);
  await first.signIn("ann");
  first.session.write(null);

  await first.signIn("ben");

  await first.close();
  const next = openTab();
  expect(await next.seen()).toEqual(nobody);
  expect(next.session.read()?.email).toBe("ben");
});

test("of two tabs that sign in one after the other, the later person gets an area of their own", async () => {
  const one = openTab();
  const other = openTab();
  expect(other.session.read()).toBeNull();
  await one.signIn("ann");

  await other.signIn("ben");

  expect(other.loads).toEqual(["here"]);
  expect(localStorage.getItem("streetthai.session.v1")).toBeNull();
  expect(localStorage.getItem("streetthai.owner.v1")).toBe("id-of-ann");
  expect(createBrowserSessionStore(createArea(openAll).openStorage).read()?.email).toBe("ben");
});

test("a session from before areas had owners names the owner of its area", async () => {
  localStorage.setItem(
    "streetthai.session.v1",
    JSON.stringify({ learnerId: "id-of-ann", email: "ann", token: "old" }),
  );
  const first = openTab();
  await annLearns(first);
  first.session.write(null);

  await first.signIn("ben");

  await first.close();
  expect(await openTab().seen()).toEqual(nobody);
});

test("a tab that is left open loads anew when another tab signs out", async () => {
  const left = openTab();
  const heard = new EventTarget();
  const loads: string[] = [];
  left.area.prefix();
  const look = followArea(
    { addEventListener: heard.addEventListener.bind(heard) },
    left.area,
    openAll,
    (address = "here") => void loads.push(address),
  );
  heard.dispatchEvent(new StorageEvent("storage", { key: "streetthai.area.v1" }));
  expect(loads).toEqual([]);

  await left.signIn("ann");
  await left.signOut();
  heard.dispatchEvent(new StorageEvent("storage", { key: "streetthai.area.v1" }));

  expect(loads).toEqual(["/"]);
  look();
  expect(loads, "also at the next page, when a browser gave up the load").toHaveLength(2);
});

test.each(["before", "first"] as const)(
  "one person sees the same with and without a sign-in, and a sign-out empties nothing (%s)",
  async (release) => {
    const guest = openTab(release);
    await annLearns(guest);
    expect(await guest.seen()).toEqual(ann);
    expect(Object.keys(localStorage).filter((key) => /area|owner/.test(key))).toEqual([]);

    await guest.signIn("ann");
    expect(await guest.seen()).toEqual(ann);
    await guest.signOut();
    expect(await guest.seen()).toEqual(ann);
    expect(guest.session.read()).toBeNull();
    expect(guest.loads).toEqual([]);
    await guest.close();

    const later = openTab(release);
    expect(await later.seen()).toEqual(ann);
    await later.signIn("ann");
    expect(await later.seen()).toEqual(ann);
    expect(later.loads).toEqual([]);
  },
);

test("when owners of areas are switched off and on again, nobody loses anything", async () => {
  const first = openTab("first");
  await annLearns(first);
  await first.signIn("ann");
  await first.signOut();
  await first.signIn("ben");
  expect(first.loads).toHaveLength(1);
  await first.close();
  const second = openTab("first");
  expect(await second.seen()).toEqual(nobody);
  second.learner.choose("male");
  second.places.open({ id: "bye" });
  await second.saved.save("bye");
  await second.close();

  const off = openTab("before");
  expect(await off.seen()).toEqual(ben);
  expect(off.session.read()?.email).toBe("ben");
  await off.signOut();
  await off.signIn("ann");
  expect(await off.seen()).toEqual(ben);
  await off.close();

  const on = openTab("first");
  await on.signOut();
  await on.signIn("ann");
  await on.close();
  const back = openTab("first");
  expect(await back.seen()).toEqual(ann);
  await back.signOut();
  await back.signIn("ben");
  await back.close();
  expect(await openTab("first").seen()).toEqual(ben);
});

test("in two tabs, a second person changes the area, and a tap in the other tab stays with the first", async () => {
  const one = openTab("first");
  await annLearns(one);
  await one.signIn("ann");
  const other = openTab("first");
  expect(other.places.read().opened).toEqual(["hello"]);
  const heard = new EventTarget();
  const loads: string[] = [];
  const tab = { addEventListener: heard.addEventListener.bind(heard) };
  followArea(tab, other.area, openAll, () => void loads.push("anew"));
  const hear = () =>
    heard.dispatchEvent(new StorageEvent("storage", { key: "streetthai.area.v1" }));

  await one.signOut();
  hear();
  expect(loads).toEqual([]);
  await one.signIn("ben");
  other.places.open({ id: "bye" });
  hear();
  expect(loads).toEqual(["anew"]);
  await one.close();
  await other.close();

  const next = openTab("first");
  expect(await next.seen()).toEqual(nobody);
  await next.signOut();
  await next.signIn("ann");
  await next.close();
  expect(await openTab("first").seen()).toEqual({ ...ann, opened: ["hello", "bye"] });
});

test.each(["before", "first"] as const)(
  "when the browser drops localStorage and keeps the database, the phrases are still there (%s)",
  async (release) => {
    const first = openTab(release);
    await annLearns(first);
    await first.signIn("ann");
    await first.close();
    localStorage.clear();

    const later = openTab(release);
    expect((await later.seen()).saved).toEqual(["hello"]);
    await later.signIn("ann");
    expect((await later.seen()).saved).toEqual(["hello"]);
    expect(later.loads).toEqual([]);
  },
);

test("a browser that blocks storage signs in as before, and nothing throws", async () => {
  const area = createArea(openBlocked);
  const heard = new EventTarget();
  const tab = { addEventListener: heard.addEventListener.bind(heard) };
  const written: unknown[] = [];
  const loads: string[] = [];
  const loadAnew = () => void loads.push("anew");
  const inTurn = inTurnAcrossTabs("area-owners-test");
  const verified = { learnerId: "id-of-ann", email: "ann", token: "t" };

  nameOwner(area, "id-of-ann");
  followArea(tab, area, openBlocked, loadAnew);
  holdArea(tab, area, () => navigator.locks)();
  heard.dispatchEvent(new StorageEvent("storage", { key: null }));
  const mustLoad = await enterArea(
    { area, openAll: openBlocked, inTurn, newName: () => "never", loadAnew },
    { write: (session) => void written.push(session) },
    verified,
  );

  expect({ mustLoad, written, loads }).toEqual({ mustLoad: false, written: [verified], loads: [] });
});

test("after the browser lost localStorage, the next person does not get the phrases that are left", async () => {
  const first = openTab();
  await annLearns(first);
  await first.signIn("ann");
  await first.close();
  localStorage.clear();

  const later = openTab();
  expect((await later.seen()).saved).toEqual(["hello"]);
  await later.signIn("ben");
  expect(later.loads).toHaveLength(1);
  await later.close();

  expect(localStorage.getItem(unsureKey)).toBe(leftFound);
  expect(await openTab().seen()).toEqual(nobody);
});

test("whoever saved phrases on a new device takes them along at the sign-in", async () => {
  const tab = openTab();
  expect(localStorage.getItem(unsureKey)).toBe(notLooked);
  await annLearns(tab);
  await tab.signIn("ann");
  expect(tab.loads).toEqual([]);
  expect(await tab.seen()).toEqual(ann);
  expect(localStorage.getItem(unsureKey)).toBeNull();
});

test("a device that has keys is not a new one, and the storage gets its name once", () => {
  localStorage.setItem("streetthai.started.v1", "1");
  noteStorage(openAll, () => "one");
  noteStorage(openAll, () => "two");
  expect({ ...localStorage }).toEqual({
    "streetthai.started.v1": "1",
    [`${storageKey}one`]: "1",
  });
});

test("a look that cannot read the saved phrases says so, and leaves the question open", async () => {
  noteStorage(openAll, () => "one");
  const bank = { documents: () => Promise.reject(new Error("no")) };
  const looking = lookForLeft(createArea(openAll), bank, inSavedTurn, clock.sleep);
  expect(await looking).toBe(false);
  expect(localStorage.getItem(unsureKey)).toBe(notLooked);

  await createLook({ open: () => Promise.reject(new Error("no")) }, clock.sleep)();
  const waits: number[] = [];
  await createLook(
    { open: () => new Promise<never>(() => {}) },
    async (ms) => void waits.push(ms),
  )();
  expect(waits).toEqual([10_000]);
});

const hello = { id: "1", phraseId: "hello", savedAt: "", isRemoved: false };

test("of two tabs that look, the answer of the first one stands", async () => {
  noteStorage(openAll, () => "one");
  const bank = {
    async documents() {
      localStorage.removeItem(unsureKey);
      return [hello];
    },
  };
  await lookForLeft(createArea(openAll), bank, inSavedTurn, clock.sleep);
  expect(localStorage.getItem(unsureKey)).toBeNull();
});

test("the look sees a save that had begun before the loss, and does not wait for a frozen tab", async () => {
  noteStorage(openAll, () => "one");
  const bank: (typeof hello)[] = [];
  const saving = Promise.withResolvers<void>();
  const save = inSavedTurn(async () => {
    await saving.promise;
    bank.push(hello);
  });
  const look = (sleep: () => Promise<void>) =>
    lookForLeft(createArea(openAll), { documents: async () => [...bank] }, inSavedTurn, sleep);
  const looking = look(clock.sleep);
  saving.resolve();
  await Promise.all([save, looking]);
  expect(localStorage.getItem(unsureKey)).toBe(leftFound);

  localStorage.setItem(unsureKey, notLooked);
  const frozen = Promise.withResolvers<void>();
  const held = inSavedTurn(() => frozen.promise);
  await look(async () => {});
  expect(localStorage.getItem(unsureKey)).toBe(leftFound);
  frozen.resolve();
  await held;
});

test.each(["first", "second"] as const)(
  "a tab that stays open while the storage is lost writes nothing back, and loads anew (%s)",
  async (release) => {
    const left = openTab(release);
    await annLearns(left);
    await left.signIn("ann");
    localStorage.clear();

    left.places.open({ id: "bye" });
    await expect(left.saved.save("bye")).rejects.toThrow(StorageLostError);

    expect(left.loads).not.toEqual([]);
    expect({ ...localStorage }).toEqual({});
    await left.close();
    const next = openTab(release);
    expect(await next.seen()).toMatchObject({ opened: [], saved: ["hello"] });
    expect(localStorage.getItem(unsureKey)).toBe(leftFound);
  },
);

test("a tab from before a loss never reads or changes the area of the person who came after it", async () => {
  const left = openTab();
  left.places.open({ id: "hello" });
  await left.signIn("ann");
  await left.close();
  localStorage.clear();
  const next = openTab();
  await next.signIn("ben");
  next.places.open({ id: "bye" });
  await next.close();
  const before = { ...localStorage };

  left.places.open({ id: "thank-you" });
  await left.signOut();

  expect(left.places.read().opened).not.toContain("bye");
  expect({ ...localStorage }).toEqual(before);
  expect(localStorage.getItem("streetthai.owner.v1")).toBe("id-of-ben");
});

test("whoever signs in where the storage was just lost gets an area of their own", async () => {
  const left = openTab();
  await annLearns(left);
  localStorage.clear();

  await left.signIn("ben");

  expect(left.loads).not.toEqual([]);
  await left.close();
  expect(localStorage.getItem(unsureKey)).toBe(leftFound);
  const next = openTab();
  expect(await next.seen()).toEqual(nobody);
  expect(next.session.read()?.email).toBe("ben");
});

test("a sign-in in a tab from before a loss keeps the session, and the tab loads anew", async () => {
  const left = openTab();
  left.places.open({ id: "hello" });
  await left.saved.load();
  await left.close();
  localStorage.clear();
  const next = openTab();
  await next.saved.load();
  await next.close();

  await left.signIn("ben");

  expect(left.loads).not.toEqual([]);
  const later = openTab();
  expect(later.session.read()?.email).toBe("ben");
  expect(await later.seen()).toEqual(nobody);
});

test.each(["focus", "pageshow", "storage"])(
  "a tab that is open during a loss loads anew when it hears of it (%s)",
  (heard) => {
    noteStorage(openAll, () => "one");
    const area = createArea(openAll);
    area.prefix();
    const tab = new EventTarget();
    const loads: string[] = [];
    followArea(
      { addEventListener: tab.addEventListener.bind(tab) },
      area,
      openAll,
      () => void loads.push("anew"),
    );
    const events: Readonly<Record<string, () => Event>> = {
      focus: () => new Event("focus"),
      pageshow: () => new PageTransitionEvent("pageshow", { persisted: true }),
      storage: () => new StorageEvent("storage", { key: `${storageKey}two` }),
    };
    const tell = () => tab.dispatchEvent(events[heard]?.() ?? new Event("none"));
    tell();
    expect(loads).toEqual([]);

    localStorage.clear();
    noteStorage(openAll, () => "two");
    tell();

    expect(loads).toEqual(["anew"]);
  },
);

test("phrases from before a loss are held back from somebody who signed in with the first release", async () => {
  const first = openTab("first");
  await annLearns(first);
  await first.signIn("ann");
  await first.close();
  localStorage.clear();
  const later = openTab("first");
  await later.signIn("ben");
  expect((await later.seen()).saved).toEqual(["hello"]);
  await later.close();

  const second = openTab();
  void second.saved.load();
  await vi.waitFor(() => expect(second.loads).toEqual(["here"]));

  expect(second.saved.read().phrases).toEqual([]);
  expect(localStorage.getItem("streetthai.owner.v1")).toBeNull();
  const next = openTab();
  expect(next.session.read()?.email).toBe("ben");
  expect(await next.seen()).toEqual(nobody);
  expect(next.loads).toEqual([]);
});

test("where the database cannot be read, a sign-in opens no empty area", async () => {
  const tab = openTab("second", { isUnreadable: true });
  tab.places.open({ id: "hello" });
  await tab.signIn("ann");

  expect(tab.loads).toEqual([]);
  expect(tab.session.read()?.email).toBe("ann");
  expect(tab.places.read().opened).toEqual(["hello"]);
  expect(localStorage.getItem(unsureKey)).toBe(notLooked);
});

test("a setting that is changed after a loss does not hide it", () => {
  localStorage.setItem("streetthai.english-first.v1", "1");
  noteStorage(openAll, () => "one");
  expect(localStorage.getItem(unsureKey)).toBe(notLooked);
});

const marked = () => Object.keys(localStorage).filter((key) => key.endsWith(unsureKey));

test("after a loss, the phrases of a later area are marked, and an area that is known is not", async () => {
  noteStorage(openAll, () => "one");
  localStorage.setItem("streetthai.area.v1", "area-now:");
  localStorage.setItem("area-known:streetthai.owner.v1", "id-of-ann");
  const databases = ["lost", "now", "known"].flatMap((name) => [
    `rxdb-dexie-streetthai-area-${name}--0--_rxdb_internal`,
    `rxdb-dexie-streetthai-area-${name}--0--memory_bank`,
  ]);

  await findLaterAreas(openAll, () => Promise.reject(new TypeError("cannot list")));
  expect(marked()).toEqual([unsureKey]);
  await findLaterAreas(openAll, async () => [
    ...databases,
    "rxdb-dexie-streetthai--0--memory_bank",
    "another",
  ]);
  expect(marked().toSorted()).toEqual([`area-lost:${unsureKey}`, unsureKey]);

  localStorage.removeItem(`area-lost:${unsureKey}`);
  await findLaterAreas(openAll, async () => databases);
  expect(marked()).toEqual([unsureKey]);
});

test.each(["a new start", "a sign-in in the open tab"])(
  "the phrases of a later area survive a loss of localStorage, also with %s",
  async (next) => {
    const first = openTab();
    await first.signIn("ann");
    await first.signOut();
    await first.close();
    const guest = openTab();
    await guest.saved.save("hello");
    const prefix = guest.area.prefix();
    await guest.close();
    localStorage.clear();

    if (next === "a new start") openTab();
    else await guest.signIn("ben");
    await findLaterAreas(openAll);

    expect(prefix).not.toBe("");
    expect(localStorage.getItem(prefix + unsureKey)).toBe(leftFound);
  },
);

test("phrases from before a loss belong to nobody, also when their owner has left the area", async () => {
  const before = openTab("first");
  await annLearns(before);
  await before.close();
  localStorage.clear();
  const after = openTab("first");
  await after.signIn("ann");
  await after.signOut();
  await after.close();
  expect(localStorage.getItem("streetthai.owner.v1")).toBe("id-of-ann");

  const second = openTab();
  expect((await second.seen()).saved).toEqual(["hello"]);

  expect(localStorage.getItem("streetthai.owner.v1")).toBeNull();
  expect(second.loads).toEqual([]);
  expect(await removeLeftProgress(second.browser, second.session)).toBe(false);
});

test("a browser that has no room for another area signs the person out, and hides nothing", async () => {
  localStorage.setItem(unsureKey, leftFound);
  const tab = openTab();
  localStorage.setItem("streetthai.owner.v1", "id-of-ann");
  tab.session.write({ learnerId: "id-of-ann", email: "ann", token: "t" });
  const full = {
    ...storageBehind(localStorage, ""),
    length: localStorage.length,
    setItem(key: string) {
      throw new DOMException(key, "QuotaExceededError");
    },
  };

  expect(await partFromUnsure({ ...tab.browser, openAll: () => full })).toBe(true);

  expect(tab.session.read()).toBeNull();
  expect(Object.keys(localStorage).filter((key) => /area-|owner|session/.test(key))).toEqual([]);
  expect(localStorage.getItem(unsureKey)).toBe(leftFound);
});

test("two tabs that start at once do not take each other for a loss", () => {
  const late = { ...storageBehind(localStorage, ""), length: 0 };
  noteStorage(openAll, () => "one");
  const one = createArea(openAll);
  one.prefix();
  noteStorage(
    () => late,
    () => "two",
  );
  const other = createArea(openAll);
  other.prefix();

  expect(nameOfStorage()).toHaveLength(2);
  expect([one.isLost(), other.isLost()]).toEqual([false, false]);
  localStorage.clear();
  expect([one.isLost(), other.isLost()]).toEqual([true, true]);
});

test("a tab that still thinks nobody is signed in cannot remove the progress of somebody who is", async () => {
  const one = openTab();
  one.places.open({ id: "hello" });
  await one.signIn("ann");
  one.session.write(null);
  const other = openTab();
  expect(other.session.read()).toBeNull();
  await one.signIn("ann");

  const isRemoved = await removeLeftProgress(other.browser, other.session);

  expect(isRemoved).toBe(false);
  expect(other.session.read()?.email).toBe("ann");
});

test("a loss brings one reload, and the next starts bring none", async () => {
  const left = openTab();
  left.places.open({ id: "hello" });
  localStorage.clear();
  left.places.open({ id: "bye" });
  expect(left.loads).toHaveLength(1);
  for (let start = 0; start < 3; start += 1) {
    const next = openTab();
    next.places.open({ id: `phrase-${start}` });
    next.learner.choose("male");
    await next.seen();
    expect({ loads: next.loads, isLost: next.area.isLost() }).toEqual({ loads: [], isLost: false });
    await next.close();
  }
});

test("a browser that forgets every key at once brings no reload", () => {
  const forgetful = { ...storageBehind(localStorage, "x"), getItem: () => null, length: 0 };
  noteStorage(
    () => forgetful,
    () => "one",
  );
  const loads: string[] = [];
  const area = createArea(
    () => forgetful,
    () => void loads.push("anew"),
  );
  area.openStorage().setItem("streetthai.places.v2", "{}");
  expect({ loads, isLost: area.isLost() }).toEqual({ loads: [], isLost: false });
});

test.each(["first", "second"] as const)(
  "a new phone without room for saved phrases still keeps the Pass, at every start (%s)",
  async (release) => {
    const at = clock.now();
    const expiresAt = new Date(at.getTime() + 60 * 86_400_000);
    for (let start = 0; start < 2; start += 1) {
      const tab = openTab(release, { hasNoRoom: true });
      const { db } = await tab.connection.open();
      await db.reconcileEntitlement(
        { status: "thailand_pass", expiresAt, passEndedAt: null, checkedAt: at },
        at,
      );
      expect(db.readOfflineEntitlement(at).hasPaidAccess).toBe(true);
      await db.savePoliteParticle("ka");
      expect(db.politeParticle()).toBe("ka");

      await expect(tab.saved.save("hello")).rejects.toThrow("could not be read");
      expect(localStorage.getItem(unsureKey)).toBe(notLooked);
      await tab.close();
    }
    const later = openTab(release);
    await later.saved.save("hello");
    expect((await later.seen()).saved).toEqual(["hello"]);
  },
);

const openFirst = () => createDb({ storage: getRxStorageDexie(), name: "streetthai" });

/** The first area has an owner, nobody could look into it, and another area is the current one. */
async function annCouldNotLook(saved: readonly string[]) {
  localStorage.setItem(unsureKey, notLooked);
  localStorage.setItem("streetthai.owner.v1", "id-of-ann");
  localStorage.setItem("streetthai.area.v1", "area-ben:");
  const { memoryBank, close } = await openFirst();
  for (const id of saved) await memoryBank.save(id, clock.now());
  await close();
  const inTurn = inTurnAcrossTabs("area-owners-test");
  const look = (openDatabase: typeof openFirst = openFirst) =>
    lookIntoFirst({ openAll, inTurn, newName: () => "new" }, openDatabase);
  return { look, partNow: () => partFromUnsure({ openAll, inTurn, newName: () => "new" }) };
}
const marks = () => ({
  unsure: localStorage.getItem(unsureKey),
  owner: localStorage.getItem("streetthai.owner.v1"),
});

test("an area that nobody could look into is looked into later, and only phrases take its owner away", async () => {
  const { look } = await annCouldNotLook(["hello"]);
  await expect(look(() => Promise.reject(new Error("no room")))).rejects.toThrow("no room");
  expect(marks()).toEqual({ unsure: notLooked, owner: "id-of-ann" });
  await look();
  expect(marks()).toEqual({ unsure: leftFound, owner: null });
});

test("somebody who never lost anything stays the owner of the first area", async () => {
  const { look, partNow } = await annCouldNotLook([]);
  expect(await partNow()).toBe(false);
  expect(marks()).toEqual({ unsure: notLooked, owner: "id-of-ann" });
  await look();
  expect(marks()).toEqual({ unsure: null, owner: "id-of-ann" });
});

test("a removal that somebody confirmed is not taken back by a look", async () => {
  const { look } = await annCouldNotLook(["hello"]);
  localStorage.setItem("streetthai.removed.v1", "1");
  await look();
  expect(marks()).toEqual({ unsure: leftFound, owner: "id-of-ann" });
});

test("a session that is not the owner's, as an old tab can leave it, has to end", () => {
  const area = createArea(openAll);
  expect(nameOwner(area, undefined)).toBe(false);
  expect(nameOwner(area, "id-of-ann")).toBe(false);
  expect(nameOwner(area, "id-of-ann")).toBe(false);
  expect(nameOwner(area, "id-of-ben")).toBe(true);
  expect(localStorage.getItem("streetthai.owner.v1")).toBe("id-of-ann");
});

test("Ben, who signed in through an old tab in the area of Ann, never gets that area", async () => {
  const area = createArea(openAll);
  nameOwner(area, "id-of-ann");
  const inTurn = inTurnAcrossTabs("area-owners-test");
  const browser = { area, openAll, inTurn, newName: () => "of-nobody", loadAnew: () => {} };

  await leaveArea(browser, { learnerId: "id-of-ben" });

  expect(localStorage.getItem("streetthai.owner.v1")).toBe("id-of-ann");
  expect(localStorage.getItem("streetthai.area.v1")).toBe("area-of-nobody:");
});

test("an open tab notices a session that is not the owner's as soon as somebody comes back to it", () => {
  const area = createArea(openAll);
  const session = createBrowserSessionStore(area.openStorage);
  nameOwner(area, "id-of-ann");
  const heard = new EventTarget();
  const tab = { addEventListener: heard.addEventListener.bind(heard) };
  const loads: string[] = [];
  followArea(
    tab,
    area,
    openAll,
    () => void loads.push("anew"),
    () => endForeignSession(area, session),
  );
  session.write({ learnerId: "id-of-ann", email: "ann", token: "t" });
  heard.dispatchEvent(new Event("focus"));
  expect(session.read()?.learnerId).toBe("id-of-ann");

  session.write({ learnerId: "id-of-ben", email: "ben", token: "t" });
  heard.dispatchEvent(new Event("focus"));
  expect(session.read()).toBeNull();
  expect(loads).toEqual([]);
});

test("who says that an ended account is not theirs starts empty, and its owner finds everything again", async () => {
  const hers = openTab();
  await hers.signIn("ann");
  await annLearns(hers);
  expect(await leaveEndedArea(hers.browser, hers.session), "while she is signed in").toBe(false);
  hers.session.write(null);
  expect(await leaveEndedArea(hers.browser, hers.session)).toBe(true);
  expect(await leaveEndedArea(hers.browser, hers.session), "a second time").toBe(false);
  await hers.close();

  const guest = openTab();
  expect(await guest.seen()).toEqual(nobody);
  await guest.signIn("ann");
  await guest.close();
  expect(await openTab().seen()).not.toEqual(nobody);
});
