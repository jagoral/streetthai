import { describe, expect, test } from "vitest";
import {
  buildModes,
  checkLibrary,
  LibraryError,
  parseStudioPack,
  type BuildMode,
} from "../index.ts";
import { dish, pack, phraseCard, priceItem, scene, topic } from "./builders.ts";

const passed = { passed: true, reviewer: "AB", date: "2027-01-20" };

function topicPack(id: string, access: "free" | "pass", overrides: Record<string, unknown> = {}) {
  const phrases = [phraseCard({ id: `${id}-phrase` })];
  return parseStudioPack(
    pack({
      id,
      spotCheck: passed,
      phrases,
      topic: topic({ access, scenes: [scene({ id: `${id}-scene`, phrases: [`${id}-phrase`] })] }),
      prices: [],
      dishes: [],
      ...overrides,
    }),
  );
}

const greetings = topicPack("greetings", "free");
const firstDays = topicPack("first-days", "free");
const shopping = topicPack("shopping", "pass");
const priceAndDish = parseStudioPack(pack({ id: "thin-slice", spotCheck: passed, phrases: [] }));
const library = [greetings, firstDays, shopping, priceAndDish];

function problems(
  mode: BuildMode,
  packs: Parameters<typeof checkLibrary>[1],
  notYetLive?: string[],
) {
  try {
    checkLibrary(mode, packs, notYetLive);
    return [];
  } catch (error) {
    if (error instanceof LibraryError) return error.problems;
    throw error;
  }
}

test("a whole, spot-checked library with both free Topics passes in every build", () => {
  for (const mode of buildModes) expect(problems(mode, library)).toEqual([]);
});

describe("every build refuses", () => {
  test("a phrase in two Topics", () => {
    const again = topicPack("fruit", "pass", {
      phrases: [phraseCard({ id: "shopping-phrase" })],
      topic: topic({ access: "pass", scenes: [scene({ id: "x", phrases: ["shopping-phrase"] })] }),
    });
    for (const mode of buildModes) {
      expect(problems(mode, [...library, again])).toEqual([
        "The id shopping-phrase is used twice.",
      ]);
    }
  });

  test("a price, a dish or a Scene that takes the id of a phrase or of another Scene", () => {
    const clash = parseStudioPack(
      pack({
        id: "more",
        spotCheck: passed,
        phrases: [],
        prices: [priceItem({ id: "shopping-phrase" })],
        dishes: [dish({ slug: "greetings-phrase" })],
      }),
    );
    const scenes = topicPack("fruit", "pass", {
      topic: topic({
        access: "pass",
        scenes: [scene({ id: "shopping-scene", phrases: ["fruit-phrase"] })],
      }),
    });
    expect(problems("internal", [...library, clash, scenes])).toEqual([
      "The id greetings-phrase is used twice.",
      "The id shopping-phrase is used twice.",
      "The Scene shopping-scene is there twice.",
    ]);
  });

  test("a pack that is there twice", () => {
    expect(problems("internal", [...library, topicPack("shopping", "pass")])).toContain(
      "The pack shopping is there twice.",
    );
  });

  test("a paid Topic labelled free, and a free one labelled pass", () => {
    for (const mode of buildModes) {
      const wrong = [greetings, topicPack("first-days", "pass"), topicPack("shopping", "free")];
      expect(problems(mode, wrong)).toEqual(
        expect.arrayContaining([
          "The Topic first-days must be free.",
          "The Topic shopping must need the Thailand Pass.",
        ]),
      );
    }
  });
});

describe("a live build refuses", () => {
  test("a missing free Topic, which other builds may lack", () => {
    const without = [firstDays, shopping, priceAndDish];
    expect(problems("live", without)).toEqual(["The free Topic greetings is missing."]);
    expect(problems("user-testing", without)).toEqual([]);
  });

  test.each([
    ["no spot-check", { spotCheck: null }],
    ["a failed spot-check", { spotCheck: { ...passed, passed: false } }],
    ["an item missing", { isWhole: false }],
    ["failed automated checks", { automatedChecksPassed: false }],
  ])("a free or a paid Topic with %s", (_name, overrides) => {
    for (const [id, access] of [
      ["first-days", "free"],
      ["shopping", "pass"],
    ] as const) {
      const packs = [...library.filter((one) => one.id !== id), topicPack(id, access, overrides)];
      expect(problems("live", packs)).toContain(`The pack ${id} is not ready to go live.`);
      expect(problems("internal", packs)).toEqual([]);
    }
  });

  test("no pack of single words, because no screen shows one", () => {
    const words = { ...priceAndDish, id: "fruits", spotCheck: null, prices: [], dishes: [] };
    expect(problems("live", [...library, words])).toEqual([]);
  });

  test("a library with nothing to sell", () => {
    expect(problems("live", [greetings, firstDays, priceAndDish])).toEqual([
      "There is no phrase for the Thailand Pass to open.",
    ]);
  });

  test("a free Topic that somebody put off, while a paid one may wait", () => {
    const early = topicPack("fruit", "pass", { spotCheck: null });
    expect(problems("live", [...library, early], ["fruit"])).toEqual([]);
    expect(problems("live", library, ["greetings"])).toContain(
      "The free Topic greetings cannot wait.",
    );
  });
});
