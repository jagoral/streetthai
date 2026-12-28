import { afterEach, beforeEach, expect, test } from "vitest";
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
  foundKey,
  isVouched,
  laterAreasKey,
  nameOwner,
  noteStorage,
  storageBehind,
  storageKey,
  StorageLostError,
  whileKept,
} from "../src/lib/area.ts";
import {
  enterArea,
  leaveArea,
  leaveEndedArea,
  removeLeftProgress,
} from "../src/lib/area-owners.ts";
import { inTurnAcrossTabs } from "../src/lib/in-turn.ts";
import { holdPayment, isPaying, PaymentOpenError } from "../src/lib/payment-hold.ts";
import { holdArea } from "../src/sync/area-hold.ts";
import { findLaterAreas } from "../src/sync/later-areas.ts";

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
function openTab(release: Release = "second") {
  const loads: string[] = [];
  const asked: string[] = [];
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
  let isOpening = false;
  const connection = createDbConnection({
    whenToLoad: async () => void (isOpening = true),
    loadStorage: async () => getRxStorageDexie(),
    get name() {
      return area.databaseName();
    },
    openStorage: area.openStorage,
    sleep: clock.sleep,
  });
  const second = { sendLast: async () => true };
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
    if (isClosed || !isOpening) return;
    isClosed = true;
    await (await connection.open()).db.close();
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
    /** Whether the app asks first, before it sends anything from here. */
    isAsked: () => !isVouched(area.openStorage(), session.read()?.token ?? ""),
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

test("what somebody learned after a sign-out stays where it is at the next sign-in, and is asked about", async () => {
  const first = openTab();
  await first.signIn("ann");
  await first.signOut();
  await first.close();
  const guest = openTab();
  await annLearns(guest);

  await guest.signIn("ben");

  expect(guest.loads).toEqual([]);
  expect(await guest.seen()).toEqual(ann);
  expect(guest.isAsked()).toBe(true);
});

test("somebody who has an area here goes back to it, and what a guest learned stays apart", async () => {
  const first = openTab();
  await annLearns(first);
  await first.signIn("ann");
  await first.signOut();
  await first.close();
  const guest = openTab();
  guest.places.open({ id: "bye" });
  await guest.signIn("ann");
  expect(guest.loads).toEqual(["here"]);
  expect(guest.session.read()).toBeNull();
  await guest.close();
  expect(await openTab().seen()).toEqual(ann);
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

test("after the browser lost localStorage, the next person is asked about the phrases that are left", async () => {
  const first = openTab();
  await annLearns(first);
  await first.signIn("ann");
  await first.close();
  localStorage.clear();

  const later = openTab();
  await later.signIn("ben");

  expect(later.loads).toEqual([]);
  expect((await later.seen()).saved).toEqual(["hello"]);
  expect(later.isAsked()).toBe(true);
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

test("whoever signs in where the storage was just lost is asked about the phrases that are left", async () => {
  const left = openTab();
  await annLearns(left);
  localStorage.clear();

  await left.signIn("ben");

  expect(left.loads).not.toEqual([]);
  await left.close();
  const next = openTab();
  expect((await next.seen()).saved).toEqual(["hello"]);
  expect(next.session.read()?.email).toBe("ben");
  expect(next.isAsked()).toBe(true);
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

test("a setting that is changed after a loss does not hide it", () => {
  localStorage.setItem("streetthai.english-first.v1", "1");
  noteStorage(openAll, () => "one");
  expect(localStorage.getItem(laterAreasKey)).toBe("1");
});

const marked = () => Object.keys(localStorage).filter((key) => key.endsWith(foundKey));

test("after a loss, the phrases of a later area are marked, and an area that is known is not", async () => {
  noteStorage(openAll, () => "one");
  localStorage.setItem("streetthai.area.v1", "area-now:");
  localStorage.setItem("area-known:streetthai.owner.v1", "id-of-ann");
  const databases = ["lost", "now", "known"].flatMap((name) => [
    `rxdb-dexie-streetthai-area-${name}--0--_rxdb_internal`,
    `rxdb-dexie-streetthai-area-${name}--0--memory_bank`,
  ]);

  await findLaterAreas(openAll, () => Promise.reject(new TypeError("cannot list")));
  expect(marked()).toEqual([]);
  await findLaterAreas(openAll, async () => [
    ...databases,
    "rxdb-dexie-streetthai--0--memory_bank",
    "another",
  ]);
  expect(marked()).toEqual([`area-lost:${foundKey}`]);

  localStorage.removeItem(`area-lost:${foundKey}`);
  await findLaterAreas(openAll, async () => databases);
  expect(marked()).toEqual([]);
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
    expect(localStorage.getItem(prefix + foundKey)).toBe("1");
  },
);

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

  await leaveArea(browser, { learnerId: "id-of-ben", token: "a-token" });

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

/** Runs `work` while a payment is open in another tab. */
async function whilePaying(work: () => Promise<void>) {
  const end = holdPayment();
  await expect.poll(() => isPaying()).toBe(true);
  try {
    await work();
  } finally {
    end();
    await expect.poll(() => isPaying()).toBe(false);
  }
}

test.each([
  ["somebody says that an ended account is not theirs", leaveEndedArea],
  ["somebody removes the progress of an ended account", removeLeftProgress],
])("while a payment is open in another tab nothing changes when %s", async (_, leave) => {
  const tab = openTab();
  await tab.signIn("ann");
  await annLearns(tab);
  tab.session.write(null);
  const before = { ...localStorage };
  await whilePaying(async () => {
    await expect(leave(tab.browser, tab.session)).rejects.toThrow(PaymentOpenError);
    expect({ ...localStorage }).toEqual(before);
  });
  expect(await leave(tab.browser, tab.session), "and after the payment it works").toBe(true);
});

test("while a payment is open in another tab, only a sign-in that would load that tab anew is refused", async () => {
  const tab = openTab();
  await tab.signIn("ann");
  tab.session.write(null);
  const before = { ...localStorage };
  await whilePaying(async () => {
    await expect(tab.signIn("ben")).rejects.toThrow(PaymentOpenError);
    expect({ ...localStorage }).toEqual(before);
    await tab.signIn("ann");
    expect(tab.session.read()?.email).toBe("ann");
    expect(tab.loads).toEqual([]);
  });
  tab.session.write(null);
  await tab.signIn("ben");
  expect(tab.loads).toEqual(["here"]);
});
