import { expect, test } from "vitest";
import { createSessionStore } from "../src/billing/session-store.ts";
import { createArea } from "../src/lib/area.ts";
import type { Sync } from "../src/sync/create-sync.ts";
import { createLazySync, longestGoodbye } from "../src/sync/lazy-sync.ts";
import { mapStorage } from "./map-storage.ts";

const never = () => new Promise<never>(() => {});
const question = {
  found: { opened: 1, saved: 0 },
  yes: async () => {},
  no: async () => {},
  later: async () => {},
};

function open(change: Partial<Sync> = {}, sleep: (ms: number) => Promise<void> = never) {
  const calls: string[] = [];
  const say = (what: string) => async () => void calls.push(what);
  const sync: Sync = {
    start: say("start"),
    sendLast: say("send last"),
    findUnclaimed: async () => question,
    findAllUnclaimed: async () => [question],
    left: { isThere: () => true, isAllSent: async () => true, remove: say("remove") },
    ...change,
  };
  const session = createSessionStore();
  session.write({ learnerId: "id", email: "ann", token: "t" });
  const isFree = Promise.withResolvers<void>();
  const loads = { failures: 0, count: 0 };
  const lazy = createLazySync(
    { area: createArea(() => mapStorage()), loadAnew: () => void calls.push("load anew") },
    session,
    async () => {
      loads.count += 1;
      if (loads.count <= loads.failures) throw new Error("no signal");
      return sync;
    },
    sleep,
    () => isFree.promise,
  );
  return { lazy, calls, loads, session, isFree: isFree.resolve };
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
  await expect(broken.lazy.sendLast()).resolves.toBeUndefined();
});
