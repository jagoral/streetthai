import { expect, test } from "vitest";
import { createFirstClip } from "../src/audio/first-clip.ts";
import { createDbConnection } from "../src/db/use-street-thai-db.ts";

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

test("the database does not load anything before it may", async () => {
  const { firstClip, load, clips } = visit();
  let loads = 0;
  const db = createDbConnection({
    whenToLoad: firstClip.isThere,
    loadStorage: () => {
      loads += 1;
      return Promise.reject(new Error("this test has no storage"));
    },
  });
  void load("/own.mp3");
  const opened = db.open().catch(() => "refused");
  await settle();
  expect(loads).toBe(0);

  clips.get("/own.mp3")?.();

  expect(await opened).toBe("refused");
  expect(loads).toBe(1);
});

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
