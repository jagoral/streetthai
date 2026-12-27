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
import { createArea, followArea, nameOwner, noteSince, unsureKey } from "../src/lib/area.ts";
import { enterArea } from "../src/lib/area-owners.ts";
import { inTurnAcrossTabs } from "../src/lib/in-turn.ts";
import { holdArea } from "../src/sync/area-hold.ts";
import { createOlderSaves } from "../src/sync/older-saves.ts";

const clock = {
  now: () => new Date("2026-12-27T09:00:00.000Z"),
  sleep: () => new Promise<void>(() => {}),
};
const openAll = () => window.localStorage;
let names = 0;
const open: (() => Promise<void>)[] = [];

/** The app without areas, with owners of areas but no exchange, and with both. */
type Release = "before" | "first" | "second";

/** The app as one load of a tab builds it, on the real storage and database of the browser. */
function openTab(release: Release = "second", now = clock.now) {
  const loads: string[] = [];
  const asked: string[] = [];
  let hasDatabase = false;
  const area = createArea(openAll);
  const session = createBrowserSessionStore(area.openStorage);
  if (release === "second") noteSince(area, now);
  const connection = createDbConnection({
    loadStorage: async () => {
      hasDatabase = true;
      return getRxStorageDexie();
    },
    get name() {
      return area.databaseName();
    },
    openStorage: area.openStorage,
    sleep: clock.sleep,
  });
  const { promise: hasLoaded, resolve: load } = Promise.withResolvers<void>();
  const loadAnew = (address = "here") => {
    loads.push(address);
    load();
  };
  const browser = {
    area,
    openAll,
    inTurn: inTurnAcrossTabs("area-owners-test"),
    newName: () => `test-${(names += 1)}`,
    loadAnew,
  };
  const second = {
    sendLast: async () => {},
    holdsOlder: createOlderSaves(connection, clock.sleep),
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
    inTurn: inTurnAcrossTabs("area-owners-test-saved"),
  });
  const places = createPlaceStore(area.openStorage);
  let isClosed = false;
  const close = async () => {
    if (isClosed) return;
    isClosed = true;
    if (hasDatabase) await (await connection.open()).db.close();
  };
  open.push(close);
  return {
    loads,
    asked,
    area,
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
  followArea(
    { addEventListener: heard.addEventListener.bind(heard) },
    left.area,
    openAll,
    () => void loads.push("anew"),
  );
  heard.dispatchEvent(new StorageEvent("storage", { key: "streetthai.area.v1" }));
  expect(loads).toEqual([]);

  await left.signIn("ann");
  await left.signOut();
  heard.dispatchEvent(new StorageEvent("storage", { key: "streetthai.area.v1" }));

  expect(loads).toEqual(["anew"]);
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

const never = () => new Promise<never>(() => {});
const nextDay = () => new Date("2026-12-28T09:00:00.000Z");

test("after the browser lost localStorage, the next person does not get the phrases that are left", async () => {
  const first = openTab();
  await annLearns(first);
  await first.signIn("ann");
  await first.close();
  localStorage.clear();

  const later = openTab("second", nextDay);
  expect((await later.seen()).saved).toEqual(["hello"]);
  await later.signIn("ben");
  expect(later.loads).toHaveLength(1);
  await later.close();

  expect(localStorage.getItem(unsureKey)).toBe("1");
  expect(await openTab().seen()).toEqual(nobody);
});

test("whoever saved phrases since the loss, or on a new device, takes them along at the sign-in", async () => {
  const tab = openTab();
  await annLearns(tab);
  await tab.signIn("ann");
  expect(tab.loads).toEqual([]);
  expect(await tab.seen()).toEqual(ann);
  expect(localStorage.getItem(unsureKey)).toBeNull();
});

test("the time is noted once, before other keys, and never on a device that has keys", () => {
  noteSince(createArea(openAll), clock.now);
  const before = { ...localStorage };
  expect(Object.values(before)).toEqual([clock.now().toISOString()]);
  noteSince(createArea(openAll), nextDay);
  expect({ ...localStorage }).toEqual(before);

  localStorage.clear();
  localStorage.setItem("streetthai.started.v1", "1");
  noteSince(createArea(openAll), nextDay);
  expect(Object.keys(localStorage)).toEqual(["streetthai.started.v1"]);
});

test("a database that cannot be read, or not in time, counts as one that somebody has used", async () => {
  const broken = createOlderSaves({ open: () => Promise.reject(new Error("no")) }, never);
  expect(await broken("2026-12-27T09:00:00.000Z")).toBe(true);
  const waits: number[] = [];
  const slow = createOlderSaves({ open: never }, async (ms) => void waits.push(ms));
  expect(await slow("2026-12-27T09:00:00.000Z")).toBe(true);
  expect(waits).toEqual([10_000]);
});
