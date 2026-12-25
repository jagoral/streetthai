import { describe, expect, test } from "vitest";
import {
  buildModes,
  checkLibrary,
  createContentCatalog,
  LibraryError,
  libraryFrom,
  parseStudioPack,
  type BuildMode,
  type PhraseAccess,
} from "../index.ts";
import {
  dish,
  femaleLine,
  maleLine,
  pack,
  phraseCard,
  priceItem,
  scene,
  topic,
} from "./builders.ts";

const passed = { passed: true, reviewer: "AB", date: "2027-01-20" };

function topicPack(id: string, access: PhraseAccess, overrides: Record<string, unknown> = {}) {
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
const introducingYourself = topicPack("introducing-yourself", "free");
const firstDays = topicPack("first-days", "free");
const sold = ["shopping-phrase", "sold-2", "sold-3", "sold-4"];
const shopping = topicPack("shopping", "pass", {
  phrases: sold.map((id) => phraseCard({ id })),
  topic: topic({ access: "pass", scenes: [scene({ id: "shopping-scene", phrases: sold })] }),
});
const priceAndDish = parseStudioPack(pack({ id: "thin-slice", spotCheck: passed, phrases: [] }));
const library = [greetings, introducingYourself, firstDays, shopping, priceAndDish];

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

test("a whole, spot-checked library with all free Topics passes in every build", () => {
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

  test("a price, a dish, a word or a Build-up with the id of a phrase, and a Scene with the id of a Scene", () => {
    const clash = parseStudioPack(
      pack({
        id: "more",
        spotCheck: passed,
        phrases: [],
        prices: [priceItem({ id: "shopping-phrase" })],
        dishes: [dish({ slug: "greetings-phrase" })],
        words: [
          {
            id: "first-days-phrase",
            status: "generated",
            meaning: "Eat",
            lines: { male: maleLine, female: femaleLine },
          },
        ],
        buildUps: [
          {
            id: "fruit-phrase",
            steps: [
              { word: "first-days-phrase" },
              { phrase: "greetings-phrase" },
              { phrase: "shopping-phrase" },
            ],
          },
        ],
      }),
    );
    const scenes = topicPack("fruit", "pass", {
      topic: topic({
        access: "pass",
        scenes: [scene({ id: "shopping-scene", phrases: ["fruit-phrase"] })],
      }),
    });
    expect(problems("internal", [...library, clash, scenes])).toEqual([
      "The id first-days-phrase is used twice.",
      "The id fruit-phrase is used twice.",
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
    const without = [introducingYourself, firstDays, shopping, priceAndDish];
    expect(problems("live", without)).toEqual([
      "The free Topic greetings is missing from packages/content/lib/packs.ts.",
    ]);
    expect(problems("user-testing", without)).toEqual([]);
  });

  test.each([
    ["no native speaker has checked its sound", { spotCheck: null }],
    ["it failed the native spot-check", { spotCheck: { ...passed, passed: false } }],
    ["some of its items are not published in their approved text", { isWhole: false }],
    ["its automated checks did not pass", { automatedChecksPassed: false }],
  ])("a free or a paid Topic when %s, and the catalog hides it", (reason, overrides) => {
    for (const [id, access] of [
      ["first-days", "free"],
      ["shopping", "pass"],
    ] as const) {
      const packs = [...library.filter((one) => one.id !== id), topicPack(id, access, overrides)];
      expect(problems("live", packs)).toContain(`The pack ${id} cannot go live: ${reason}.`);
      expect(problems("internal", packs)).toEqual([]);
      const shown = createContentCatalog("live", libraryFrom(packs)).phrases;
      expect(shown.map(({ topicId }) => topicId)).not.toContain(id);
      expect(shown.length).toBeGreaterThan(0);
    }
  });

  test.each([
    ["only words", { phrases: [], topic: undefined }],
    [
      "only placeholders",
      { phrases: [phraseCard({ id: "greetings-phrase", status: "placeholder" })] },
    ],
  ])("a free Topic with %s", (_name, overrides) => {
    const empty = topicPack("greetings", "free", overrides);
    expect(problems("live", [empty, introducingYourself, firstDays, shopping])).toEqual([
      "The Topic greetings has no phrase to show.",
    ]);
  });

  test("no pack of single words, because no screen shows one", () => {
    const words = { ...priceAndDish, id: "fruits", spotCheck: null, prices: [], dishes: [] };
    expect(problems("live", [...library, words])).toEqual([]);
  });

  test("a library with nothing to sell", () => {
    expect(problems("live", [greetings, introducingYourself, firstDays, priceAndDish])).toEqual([
      "There is no phrase for the Thailand Pass to open.",
    ]);
    const hidden = topicPack("shopping", "pass", {
      phrases: [phraseCard({ id: "shopping-phrase", status: "placeholder" })],
    });
    expect(problems("live", [greetings, introducingYourself, firstDays, hidden])).toEqual([
      "The Topic shopping has no phrase to show.",
      "There is no phrase for the Thailand Pass to open.",
    ]);
    expect(problems("live", library, ["shopping"])).toEqual([
      "There is no phrase for the Thailand Pass to open.",
    ]);
  });

  test("a library that sells no more phrases than it gives away", () => {
    const small = topicPack("shopping", "pass");
    const free = [greetings, introducingYourself, firstDays];
    expect(problems("live", [...free, small])).toEqual([
      "The Thailand Pass opens 1 phrases, which is not more than the 3 free ones.",
    ]);
    expect(problems("user-testing", [...free, small])).toEqual([]);
  });

  test("a free Topic that somebody put off, while a paid one may wait and stays hidden", () => {
    const early = topicPack("fruit", "pass", { spotCheck: null });
    expect(problems("live", [...library, early], ["fruit"])).toEqual([]);
    const ready = [...library, topicPack("fruit", "pass")];
    const live = createContentCatalog("live", libraryFrom(ready), ["fruit"]);
    const topics = live.phrases.map(({ topicId }) => topicId);
    expect([...new Set(topics)].toSorted()).toEqual([
      "first-days",
      "greetings",
      "introducing-yourself",
      "shopping",
    ]);
    expect(problems("live", library, ["greetings"])).toContain(
      "The free Topic greetings cannot wait.",
    );
  });
});
