import { expect, test } from "vitest";
import { createSessionStore } from "../src/billing/session-store.ts";
import { createArea } from "../src/lib/area.ts";
import { noteSignOut } from "../src/lib/signed-out.ts";
import type { Sync } from "../src/sync/create-sync.ts";
import { createLazySync, longestGoodbye } from "../src/sync/lazy-sync.ts";
import { mapStorage } from "./map-storage.ts";

const never = () => new Promise<never>(() => {});
const question = {
  found: { opened: 1, saved: 0, phrases: ["hello"] },
  account: "ann@example.com",
  yes: async () => {},
  no: async () => {},
};

function open(change: Partial<Sync> = {}, sleep: (ms: number) => Promise<void> = never) {
  const calls: string[] = [];
  const say = (what: string) => async () => void calls.push(what);
  const sync: Sync = {
    start: say("start"),
    async sendLast() {
      calls.push("send last");
      return true;
    },
    noteLast: say("note last"),
    findUnclaimed: async () => question,
    findAllUnclaimed: async () => [question],
    left: {
      isAllSent: async () => true,
      remove: say("remove"),
      leave: say("leave"),
      look: async () => ({ isAllSent: true, others: [], ofNobody: 0 }),
    },
    ...change,
  };
  const session = createSessionStore();
  session.write({ learnerId: "id", email: "ann", token: "t" });
  const all = mapStorage();
  const tab = mapStorage();
  const line = { isBlocked: false };
  const openAll = () => {
    if (line.isBlocked) throw new DOMException("blocked", "SecurityError");
    return all;
  };
  const isFree = Promise.withResolvers<void>();
  const loads = { failures: 0, count: 0 };
  const phone = { today: "2026-12-27" };
  const lazy = createLazySync(
    {
      area: createArea(openAll),
      openAll,
      inTurn: (work) => work(),
      newName: () => "new",
      loadAnew: () => void calls.push("load anew"),
    },
    session,
    async () => {
      loads.count += 1;
      if (loads.count <= loads.failures) throw new Error("no signal");
      return sync;
    },
    sleep,
    () => isFree.promise,
    () => phone.today,
    () => undefined,
    () => tab,
  );
  return { lazy, tab, calls, loads, session, all, line, phone, isFree: isFree.resolve };
}

test("nothing loads before the page is ready, and a second start does nothing", async () => {
  const { lazy, calls, loads, isFree } = open();
  lazy.start();
  lazy.start();
  await Promise.resolve();
  expect(loads.count).toBe(0);
  isFree();
  expect(await lazy.lookOnce()).toBe(question);
  expect([loads.count, calls]).toEqual([1, ["start"]]);
});

test("a guest is asked nothing", async () => {
  const { lazy, session, isFree } = open();
  session.write(null);
  lazy.start();
  isFree();
  expect(await lazy.lookOnce()).toBeUndefined();
});

test("code that did not come is asked for again", async () => {
  const app = open();
  app.loads.failures = 1;
  app.lazy.start();
  app.isFree();
  expect(await app.lazy.lookOnce()).toBe(question);
  expect(app.loads.count).toBe(2);
});

test("a sign-out waits three seconds at most, and no fault stops it", async () => {
  const waits: number[] = [];
  const slow = open({ sendLast: never }, async (ms) => void waits.push(ms));
  await slow.lazy.sendLast();
  expect(waits).toEqual([longestGoodbye]);

  const broken = open();
  broken.loads.failures = 1;
  await expect(broken.lazy.sendLast()).resolves.toBe(false);
});

test("after a session has ended the app asks once a day whose account it is, and never a guest", () => {
  const { lazy, session, all, phone } = open();
  all.setItem("streetthai.owner.v1", "id");
  expect(lazy.left.isToAsk(), "while somebody is signed in").toBe(false);
  session.write(null);
  expect(lazy.left.isToAsk()).toBe(true);
  lazy.left.noteAsked();
  expect(lazy.left.isToAsk()).toBe(false);
  phone.today = "2026-12-28";
  expect(lazy.left.isToAsk()).toBe(true);

  all.setItem("streetthai.area.v1", "area-next:");
  expect(lazy.left.isToAsk(), "in the moment after a sign-out").toBe(false);
  const guest = open();
  guest.session.write(null);
  expect(guest.lazy.left.isToAsk()).toBe(false);
});

test("in a browser that blocks the storage nobody is asked, and there is nothing to remove", () => {
  const { lazy, session, line } = open();
  session.write(null);
  line.isBlocked = true;
  expect(lazy.left.isToAsk()).toBe(false);
  expect(lazy.left.hidden()).toBeUndefined();
  expect(lazy.left.toRemove()).toEqual([]);
  expect(() => lazy.left.noteAsked()).not.toThrow();
});

test("after a sign-out the tab says once whether everything was sent, and only in the area that began then", () => {
  const { lazy, session, tab } = open();
  noteSignOut("", false, () => tab);
  expect(lazy.left.signedOut(), "while somebody is signed in").toBeUndefined();
  session.write(null);
  expect([lazy.left.signedOut(), lazy.left.isToAsk()]).toEqual(["some", true]);
  noteSignOut("area-later:", true, () => tab);
  expect(lazy.left.signedOut(), "in another area").toBeUndefined();
  noteSignOut("", true, () => tab);
  expect(lazy.left.signedOut()).toBe("all");
  lazy.left.forgetSignOut();
  expect([lazy.left.signedOut(), lazy.left.isToAsk()]).toEqual([undefined, false]);
});

test("a sign-out knows that everything was sent only from the account, and not after a wait", async () => {
  expect(await open().lazy.sendLast()).toBe(true);
  expect(await open({ sendLast: never }, async () => {}).lazy.sendLast()).toBe(false);
  const broken = open();
  broken.loads.failures = 1;
  expect(await broken.lazy.sendLast()).toBe(false);
});

test("a session ends and hides, also when the note takes too long or its code does not load", async () => {
  const waits: number[] = [];
  const slow = open({ noteLast: never }, async (ms) => void waits.push(ms));
  const broken = open();
  broken.loads.failures = 1;
  const quick = open({ noteLast: async (done) => done() }, async () => {});
  for (const { lazy, session, all, calls } of [slow, broken, quick]) {
    all.setItem("streetthai.owner.v1", "id");
    await lazy.endSession("t");
    expect(session.read()).toBeNull();
    expect(all.getItem("streetthai.area.v1")).toBe("area-new:");
    expect(calls).toEqual(["load anew"]);
  }
  expect(waits).toEqual([longestGoodbye]);
});

test("whoever waits for what the account brings waits for the first exchange, and five seconds at most", async () => {
  const { lazy, calls, isFree } = open();
  let isNewest = false;
  const newest = lazy.whenNewest().then(() => (isNewest = true));
  await new Promise((resolve) => setTimeout(resolve));
  expect(isNewest, "nothing has started").toBe(false);
  lazy.start();
  isFree();
  await newest;
  expect(calls).toContain("start");
  const waits: number[] = [];
  const slow = open({ start: never }, async (ms) => void waits.push(ms));
  slow.lazy.start();
  slow.isFree();
  await slow.lazy.whenNewest();
  expect(waits).toContain(5_000);
});
