import { createContentCatalog, indexOf } from "@streetthai/content";
import { expect, test } from "vitest";
import type { EntitlementView } from "../src/billing/use-entitlement.ts";
import { PACK_WAIT_MS, loadTopicCards } from "../src/features/topics/topic-cards.ts";
import { frozenPacks } from "./frozen-pack.ts";

const withPass: EntitlementView = {
  status: "thailand_pass",
  hasPaidAccess: true,
  inOfflineAllowance: false,
  expiresAt: null,
  offlineAllowanceEndsAt: null,
  passEndedAt: null,
};

test("with the Pass a paid Topic opens once its own pack is loaded, so going back finds it whole", async () => {
  const { opening, arrive, content, asked } = open("shopping", withPass);
  expect(await isDone(opening)).toBe(false);
  arrive();
  expect(await opening).toEqual([]);
  expect(asked).toEqual(["shopping"]);
  const own = content.phrases.filter(({ topicId }) => topicId === "shopping");
  expect(own.every(({ id }) => content.peekPhrase(id) !== undefined)).toBe(true);
});

test("a paid Topic opens without its cards when they take too long", async () => {
  const { opening, passTime, waits } = open("shopping", withPass);
  expect(await isDone(opening)).toBe(false);
  passTime();
  expect(await opening).toEqual([]);
  expect(waits).toEqual([PACK_WAIT_MS]);
});

test("without the Pass, or before the app knows, a paid Topic asks for no card", async () => {
  for (const access of [undefined, { ...withPass, hasPaidAccess: false }]) {
    const { opening, waits, asked } = open("shopping", access);
    expect(await opening).toEqual([]);
    expect([waits, asked]).toEqual([[], []]);
  }
});

test("a free Topic opens with all its cards, and carries only what its rows show", async () => {
  const cards = await open("first-days", undefined).opening;
  expect(cards).toHaveLength(15);
  expect(new Set(cards.flatMap((card) => Object.keys(card)))).toEqual(
    new Set(["id", "meaning", "lines"]),
  );
  const lines = cards.flatMap((card) => Object.values(card.lines));
  expect(new Set(lines.flatMap((line) => Object.keys(line)))).toEqual(
    new Set(["syllables", "clip"]),
  );
});

function open(id: string, access: EntitlementView | undefined) {
  const asked: string[] = [];
  const network = Promise.withResolvers<void>();
  const time = Promise.withResolvers<void>();
  const waits: number[] = [];
  const content = createContentCatalog("internal", {
    loadOrderLines: async () => [],
    loadVerbLines: async () => [],
    index: indexOf(frozenPacks),
    entries: frozenPacks.map((pack) => ({
      id: pack.id,
      async load() {
        if (pack.topic?.access === "pass") {
          asked.push(pack.id);
          await network.promise;
        }
        return pack;
      },
    })),
  });
  const clock = {
    sleep(ms: number) {
      waits.push(ms);
      return time.promise;
    },
  };
  const topic = content.topics.find((one) => one.id === id);
  if (topic === undefined) throw new Error(`the library has no Topic ${id}`);
  return {
    content,
    asked,
    waits,
    arrive: () => network.resolve(),
    passTime: () => time.resolve(),
    opening: loadTopicCards({ content, access: { read: () => access }, clock }, topic),
  };
}

/** Whether a promise has settled after everything that can run now has run. */
async function isDone<Value>(promise: Promise<Value>): Promise<boolean> {
  const turn = new Promise((resolve) => {
    setTimeout(() => resolve("waiting"), 0);
  });
  return (await Promise.race([promise, turn])) !== "waiting";
}
