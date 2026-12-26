import { expect, test } from "vitest";
import { createFirstClip } from "../src/audio/first-clip.ts";
import { createSystemClock } from "../src/billing/clock.ts";
import { createDbConnection } from "../src/db/use-street-thai-db.ts";
import { createSavedStore } from "../src/features/saved/saved-store.ts";
import { mapStorage } from "./map-storage.ts";

const askWithin = 1;
const comeWithin = 2;

test("the first clip of a page goes first, and the clips after it are not waited for", async () => {
  const { firstClip, clips, load } = visit();
  const there = follow(firstClip.isThere());
  await settle();
  expect(there.isDone).toBe(false);

  void load("/own.mp3");
  void load("/reply.mp3");
  await settle();
  expect(there.isDone).toBe(false);

  clips.get("/own.mp3")?.();
  await settle();
  expect(there.isDone).toBe(true);
});

test("a page that asks for no clip holds nothing back for long", async () => {
  const { firstClip, wake } = visit();
  const there = follow(firstClip.isThere());

  wake(askWithin);
  await settle();

  expect(there.isDone).toBe(true);
});

test("a clip that does not come is waited for only so long", async () => {
  const { firstClip, load, wake } = visit();
  void load("/own.mp3");
  const there = follow(firstClip.isThere());
  await settle();
  expect(there.isDone).toBe(false);

  wake(comeWithin);
  await settle();

  expect(there.isDone).toBe(true);
});

test("an opening that can wait loads nothing before the first clip is there", async () => {
  const { load, clips, db, loads } = visitWithDatabase();
  void load("/own.mp3");
  const opened = db.open({ canWait: true }).catch(() => "refused");
  await settle();
  expect(loads()).toBe(0);

  clips.get("/own.mp3")?.();

  expect(await opened).toBe("refused");
  expect(loads()).toBe(1);
});

test.each(["Save", "polite word"])(
  "a write of the learner (%s) opens the database while the first clip still loads",
  async (write) => {
    const { load, db, loads } = visitWithDatabase();
    const saved = createSavedStore({
      connection: db,
      clock: createSystemClock(),
      openStorage: () => mapStorage(),
      inTurn: (work) => work(),
    });
    void load("/own.mp3");
    void saved.load();
    db.learner.subscribe(() => {});
    await settle();
    expect(loads()).toBe(0);

    if (write === "Save") void saved.save("hello").catch(() => {});
    else db.learner.choose("female");
    await settle();

    expect(loads()).toBe(1);
  },
);

function visitWithDatabase() {
  const { firstClip, load, clips } = visit();
  let loads = 0;
  const db = createDbConnection({
    whenToLoad: firstClip.isThere,
    loadStorage: () => {
      loads += 1;
      return Promise.reject(new Error("this test has no storage"));
    },
  });
  return { load, clips, db, loads: () => loads };
}

function visit() {
  const clips = new Map<string, () => void>();
  const sleepers = new Map<number, () => void>();
  const firstClip = createFirstClip({
    sleep: (ms) => new Promise((resolve) => sleepers.set(ms, resolve)),
    askWithin,
    comeWithin,
  });
  return {
    firstClip,
    clips,
    load: firstClip.watch((url) => new Promise((resolve) => clips.set(url, resolve))),
    wake: (ms: number) => sleepers.get(ms)?.(),
  };
}

function follow(promise: Promise<void>) {
  const state = { isDone: false };
  void promise.then(() => {
    state.isDone = true;
  });
  return state;
}

async function settle(): Promise<void> {
  for (let turn = 0; turn < 20; turn += 1) await Promise.resolve();
}
