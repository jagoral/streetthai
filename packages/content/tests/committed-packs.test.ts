import { expect, test } from "vitest";
import { createContentCatalog, voices } from "../index.ts";

const catalog = createContentCatalog("user-testing");
const [phrases, prices, dishes] = await Promise.all([
  catalog.listPhrases(),
  catalog.listPrices(),
  catalog.listDishes(),
]);

test("invited testers get the whole generated thin slice", async () => {
  expect([phrases.length, prices.length, dishes.length]).toEqual([47, 16, 30]);
  const statuses = [...phrases, ...prices, ...dishes].map((item) => item.status);
  expect(new Set(statuses)).toEqual(new Set(["generated"]));
});

test("a live build loads nothing until a native spot-check passes", async () => {
  expect(await createContentCatalog("live").listPacks()).toEqual([]);
});

test("every line, replies included, has its own Preview Audio clip on R2 in both voices", () => {
  const lines = voices.flatMap((voice) => [
    ...phrases.flatMap((card) => [
      card.lines[voice],
      ...card.replyVariants.map((reply) => reply.lines[voice]),
    ]),
    ...prices.map((item) => item.lines[voice]),
    ...dishes.map((dish) => dish.sentences[voice]),
  ]);
  const clips = lines.map((line) => line?.clip);
  expect(clips).toHaveLength(374);
  expect(new Set(clips.map((clip) => clip?.source))).toEqual(new Set(["preview"]));
  expect(new Set(clips.map((clip) => clip?.url)).size).toBe(374);
  for (const clip of clips) {
    expect(clip?.url).toMatch(/^https:\/\/audio\.streetthai\.app\/preview\/thin-slice\/.+\.mp3$/);
  }
});

test("each voice says at least four different prices, so every drill question has four choices", () => {
  for (const voice of voices) {
    const amounts = prices.filter((item) => item.lines[voice]?.clip).map((item) => item.amount);
    expect(new Set(amounts).size).toBeGreaterThanOrEqual(4);
  }
});

test("every phrase has two Reply Variants", () => {
  expect(phrases.filter((card) => card.replyVariants.length !== 2)).toEqual([]);
});
