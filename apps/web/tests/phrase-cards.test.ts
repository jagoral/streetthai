import { createContentCatalog, indexOf } from "@streetthai/content";
import { expect, test } from "vitest";
import type { EntitlementView } from "../src/billing/use-entitlement.ts";
import { loadPhrasesTab } from "../src/features/phrases/phrase-cards.ts";
import { frozenPacks } from "./frozen-pack.ts";

const withPass: EntitlementView = {
  status: "thailand_pass",
  hasPaidAccess: true,
  inOfflineAllowance: false,
  expiresAt: null,
  offlineAllowanceEndsAt: null,
  passEndedAt: null,
};

test("with the Pass the tab opens once its cards are loaded, so going back finds the whole list", async () => {
  const { opening, arrive, content } = open(withPass);
  expect(await isDone(opening)).toBe(false);
  arrive();
  expect(await opening).toHaveLength(15);
  expect(content.phrases.every(({ id }) => content.peekPhrase(id) !== undefined)).toBe(true);
});

test("the tab opens with the free cards when the others take too long", async () => {
  const { opening, passTime, waits } = open(withPass);
  expect(await isDone(opening)).toBe(false);
  passTime();
  expect(await opening).toHaveLength(15);
  expect(waits).toEqual([5_000]);
});

test("without the Pass, or before the app knows, the tab waits for no Pass card", async () => {
  for (const access of [undefined, { ...withPass, hasPaidAccess: false }]) {
    const { opening, waits } = open(access);
    expect(await opening).toHaveLength(15);
    expect(waits).toEqual([]);
  }
});

function open(access: EntitlementView | undefined) {
  const network = Promise.withResolvers<void>();
  const time = Promise.withResolvers<void>();
  const waits: number[] = [];
  const content = createContentCatalog("internal", {
    index: indexOf(frozenPacks),
    entries: frozenPacks.map((pack) => ({
      id: pack.id,
      async load() {
        if (pack.topic?.access === "pass") await network.promise;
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
  return {
    content,
    waits,
    arrive: () => network.resolve(),
    passTime: () => time.resolve(),
    opening: loadPhrasesTab({ content, access: { read: () => access }, clock }),
  };
}

/** Whether a promise has settled after everything that can run now has run. */
async function isDone(promise: Promise<unknown>): Promise<boolean> {
  const turn = new Promise((resolve) => {
    setTimeout(() => resolve("waiting"), 0);
  });
  return (await Promise.race([promise, turn])) !== "waiting";
}
