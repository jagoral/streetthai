import { expect, test } from "vitest";
import { createContentCatalog, packEntriesFrom, parseStudioPack } from "../index.ts";
import { pack, phraseCard, scene, topic } from "./builders.ts";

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
  const catalog = createContentCatalog("internal", packEntriesFrom([taxi, market]));
  expect(await catalog.getPhrase("stop-here")).toMatchObject({ access: "free", topicId: "taxi" });
  expect(await catalog.getPhrase("bargain")).toMatchObject({ access: "pass", topicId: "market" });
  const stamps = (await catalog.listPhrases()).map(({ topicId, access }) => `${topicId} ${access}`);
  expect(new Set(stamps)).toEqual(new Set(["taxi free", "market pass"]));
});

test("the list keeps its stored order across Topics, and newer phrases follow in Scene order", async () => {
  const catalog = createContentCatalog("internal", packEntriesFrom([taxi, market]));
  expect((await catalog.listPhrases()).map(({ id }) => id)).toEqual([
    "less-spicy",
    "stop-here",
    "how-much",
    "drive-on",
    "bargain",
  ]);
});

test("a phrase that a build hides leaves its Scene, and an empty Scene and Topic go too", async () => {
  const hidden = parseStudioPack({
    ...taxi,
    phrases: taxi.phrases.map((card) =>
      card.id === "less-spicy" ? card : { ...card, status: "placeholder" },
    ),
  });
  const catalog = createContentCatalog("user-testing", packEntriesFrom([hidden]));
  expect((await catalog.loadPack("taxi"))?.topic).toMatchObject({
    scenes: [{ id: "end", phrases: ["less-spicy"] }],
    bestKnown: "less-spicy",
  });
  const empty = parseStudioPack({
    ...market,
    phrases: market.phrases.map((card) => ({ ...card, status: "placeholder" })),
  });
  const without = createContentCatalog("user-testing", packEntriesFrom([empty]));
  expect((await without.loadPack("market"))?.topic).toBeUndefined();
  expect(await without.listPhrases()).toEqual([]);
});

test("a pack that did not load is asked for again", async () => {
  let isOffline = true;
  const catalog = createContentCatalog("internal", [
    {
      id: "taxi",
      load: async () => {
        if (isOffline) throw new TypeError("offline");
        return taxi;
      },
    },
  ]);
  await expect(catalog.listPhrases()).rejects.toThrow("offline");
  isOffline = false;
  expect(await catalog.listPhrases()).toHaveLength(3);
});
