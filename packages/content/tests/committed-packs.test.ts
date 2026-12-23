import { expect, test } from "vitest";
import { createContentCatalog, voices } from "../index.ts";

const rideableClips = 354;

const catalog = createContentCatalog("user-testing");
const [phrases, prices, dishes] = await Promise.all([
  catalog.listPhrases(),
  catalog.listPrices(),
  catalog.listDishes(),
]);

test("invited testers get the whole generated thin slice", async () => {
  expect([phrases.length, prices.length, dishes.length]).toEqual([49, 16, 30]);
  const statuses = [...phrases, ...prices, ...dishes].map((item) => item.status);
  expect(new Set(statuses)).toEqual(new Set(["generated"]));
});

test("15 everyday phrases are free, and the Thailand Pass opens the other 34 with 68 replies", () => {
  const free = phrases.filter((card) => card.access === "free");
  const pass = phrases.filter((card) => card.access === "pass");
  expect(new Set(free.map((card) => card.id))).toEqual(
    new Set([
      "not-spicy",
      "no-chili",
      "takeaway",
      "bottle-of-water",
      "less-sweet",
      "delicious",
      "how-much",
      "check-bill",
      "pay-by-scan",
      "pay-cash",
      "stop-here",
      "where-toilet",
      "dont-understand",
      "speak-slowly",
      "learning-thai",
    ]),
  );
  expect(pass).toHaveLength(34);
  expect(pass.flatMap((card) => card.replyVariants)).toHaveLength(68);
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
  expect(clips).toHaveLength(386);
  expect(new Set(clips.map((clip) => clip?.source))).toEqual(new Set(["preview"]));
  expect(new Set(clips.map((clip) => clip?.url)).size).toBe(386);
  for (const clip of clips) {
    expect(clip?.url).toMatch(/^https:\/\/audio\.streetthai\.app\/preview\/thin-slice\/.+\.mp3$/);
  }
});

test("every clip a ball can ride starts each syllable once, in order and inside the clip", () => {
  const lines = voices.flatMap((voice) => [
    ...phrases.flatMap((card) => [
      card.lines[voice],
      ...card.replyVariants.map((reply) => reply.lines[voice]),
    ]),
    ...dishes.map((dish) => dish.sentences[voice]),
  ]);
  expect(lines).toHaveLength(rideableClips);
  const wrong = lines.filter(({ syllables, clip }) => {
    const { starts = [], ends = [], length = 0 } = clip?.timing ?? {};
    const inOrder = starts.every((start, index) => {
      const end = ends[index] ?? Number.NaN;
      return (
        start > (starts[index - 1] ?? -1) && start < end && end <= (starts[index + 1] ?? length)
      );
    });
    return starts.length !== syllables.length || ends.length !== syllables.length || !inOrder;
  });
  expect(wrong.map(({ clip }) => clip?.url)).toEqual([]);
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
