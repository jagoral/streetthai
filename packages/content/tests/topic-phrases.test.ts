import { expect, test } from "vitest";
import { createContentCatalog, indexOf, libraryFrom, parseStudioPack } from "../index.ts";
import { femaleLine, maleLine, pack, phraseCard, scene, topic } from "./builders.ts";

const taxi = parseStudioPack(
  pack({
    id: "taxi",
    phrases: ["stop-here", "drive-on", "less-spicy"].map((id) => phraseCard({ id })),
    topic: topic({
      scenes: [
        scene({ id: "start", phrases: ["drive-on"] }),
        scene({ id: "end", phrases: ["stop-here", "less-spicy"] }),
      ],
      bestKnown: "stop-here",
    }),
  }),
);
const market = parseStudioPack(
  pack({
    id: "market",
    phrases: [phraseCard({ id: "bargain" }), phraseCard({ id: "how-much" })],
    topic: topic({
      access: "pass",
      scenes: [scene({ id: "stall", phrases: ["how-much", "bargain"] })],
    }),
    prices: [],
    dishes: [],
  }),
);

test("each phrase carries the access and the id of its Topic", async () => {
  const catalog = createContentCatalog("internal", libraryFrom([taxi, market]));
  expect(await catalog.getPhrase("stop-here")).toMatchObject({ access: "free", topicId: "taxi" });
  expect(await catalog.getPhrase("bargain")).toMatchObject({ access: "pass", topicId: "market" });
  const stamps = catalog.phrases.map(({ topicId, access }) => `${topicId} ${access}`);
  expect(new Set(stamps)).toEqual(new Set(["taxi free", "market pass"]));
});

test("the phrases stand in the order of their Topics and Scenes", async () => {
  const catalog = createContentCatalog("internal", libraryFrom([taxi, market]));
  expect(catalog.phrases.map(({ id }) => id)).toEqual([
    "drive-on",
    "stop-here",
    "less-spicy",
    "how-much",
    "bargain",
  ]);
});

test("a phrase that a build hides leaves its Scene, and an empty Scene and Topic go too", async () => {
  const hidden = parseStudioPack({
    ...taxi,
    topic: { ...taxi.topic, bestKnown: "less-spicy" },
    phrases: taxi.phrases.map((card) =>
      card.id === "less-spicy" ? card : { ...card, status: "placeholder" },
    ),
  });
  const catalog = createContentCatalog("user-testing", libraryFrom([hidden]));
  expect(catalog.topics).toMatchObject([
    { id: "taxi", scenes: [{ id: "end", phrases: [{ id: "less-spicy" }] }] },
  ]);
  expect((await catalog.loadTopic("taxi"))?.phrases.map(({ id }) => id)).toEqual(["less-spicy"]);
  const empty = parseStudioPack({
    ...market,
    phrases: market.phrases.map((card) => ({ ...card, status: "placeholder" })),
  });
  const without = createContentCatalog("user-testing", libraryFrom([empty]));
  expect(without.topics).toEqual([]);
  expect(await without.loadTopic("market")).toBeUndefined();
  expect(without.phrases).toEqual([]);
});

test("a pack that did not load is asked for again", async () => {
  let isOffline = true;
  const catalog = createContentCatalog("internal", {
    loadOrderLines: async () => [],
    loadVerbLines: async () => [],
    index: indexOf([taxi]),
    entries: [
      {
        id: "taxi",
        load: async () => {
          if (isOffline) throw new TypeError("offline");
          return taxi;
        },
      },
    ],
  });
  await expect(catalog.getPhrase("drive-on")).rejects.toThrow("offline");
  isOffline = false;
  expect((await catalog.getPhrase("drive-on"))?.id).toBe("drive-on");
});

test("the whole library is there at once, in the order of its Topics, before a pack loads", () => {
  const catalog = createContentCatalog("internal", {
    loadOrderLines: async () => [],
    loadVerbLines: async () => [],
    index: indexOf([taxi, market]),
    entries: [],
  });
  expect(catalog.topics.map(({ id, title, access }) => [id, title, access])).toEqual([
    ["taxi", "Getting around", "free"],
    ["market", "Getting around", "pass"],
  ]);
  expect(catalog.topics[0]?.bestKnown).toEqual({
    id: "stop-here",
    meaning: "Please pull over right in front of the market on the left.",
    strokes: {
      male: ["low", "high", "high", "high"].map((tone) => ({ tone, joinsNext: false })),
      female: ["falling", "mid", "high"].map((tone) => ({ tone, joinsNext: false })),
    },
  });
  expect(catalog.phrases.find(({ id }) => id === "bargain")).toEqual({
    id: "bargain",
    meaning: "Please pull over right in front of the market on the left.",
    topicId: "market",
    access: "pass",
    tones: { male: "low", female: "falling" },
    replies: 0,
  });
});

test("a Topic opens with its cards in Scene order, its words and the Build-ups it can show", async () => {
  const fromOtherTopic = {
    id: "from-taxi",
    steps: [{ word: "chili" }, { phrase: "drive-on" }, { phrase: "more-chili" }],
  };
  const own = {
    id: "own",
    steps: [{ word: "chili" }, { phrase: "no-chili" }, { phrase: "more-chili" }],
  };
  const kitchen = parseStudioPack(
    pack({
      id: "kitchen",
      phrases: [phraseCard({ id: "no-chili" }), phraseCard({ id: "more-chili" })],
      topic: topic({ scenes: [scene({ id: "wok", phrases: ["more-chili", "no-chili"] })] }),
      words: [
        {
          id: "chili",
          status: "generated",
          meaning: "Chili",
          lines: { male: maleLine, female: femaleLine },
        },
      ],
      buildUps: [own, fromOtherTopic],
    }),
  );
  const both = createContentCatalog("internal", libraryFrom([taxi, kitchen]));
  const opened = await both.loadTopic("kitchen");
  expect(opened?.phrases.map(({ id }) => id)).toEqual(["more-chili", "no-chili"]);
  expect(opened?.words.map(({ id }) => id)).toEqual(["chili"]);
  expect(opened?.buildUps).toEqual([own, fromOtherTopic]);

  const alone = createContentCatalog("internal", libraryFrom([kitchen]));
  expect((await alone.loadTopic("kitchen"))?.buildUps).toEqual([own]);
});
