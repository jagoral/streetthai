import { describe, expect, test } from "vitest";
import {
  createContentCatalog,
  libraryFrom,
  parseStudioPack,
  stallPhrases,
  type BuildMode,
} from "../index.ts";
import { committedLibrary } from "../committed.ts";
import { pack, phraseCard } from "./builders.ts";

const passed = { passed: true, reviewer: "TFL reviewer", date: "2026-12-01" };

describe("the talk at the drinks stall", () => {
  test("has its lines and three prices in the library, each in both voices with every Word Meaning", async () => {
    const talk = await createContentCatalog("user-testing", committedLibrary).getStallTalk();
    expect(Object.values(talk?.lines ?? {}).map(({ meaning }) => meaning)).toEqual([
      "I'll take it to go, please.",
      "How much is this?",
      "Can I pay by card?",
      "Thank you.",
      "Wait a moment, please.",
      "I only take cash.",
      "Come again!",
    ]);
    const prices = talk?.prices ?? [];
    expect(prices.map((price) => [price.baht, price.card.meaning])).toEqual([
      [20, "Twenty baht."],
      [50, "Fifty baht."],
      [100, "It's one hundred baht."],
    ]);
    const cards = [...Object.values(talk?.lines ?? {}), ...prices.map((price) => price.card)];
    for (const { lines } of cards) {
      expect([lines.male, lines.female].every(({ clip }) => clip !== undefined)).toBe(true);
      expect(lines.male.wordMeanings?.length).toBeGreaterThan(0);
    }
  });

  test("asks only for phrases that are free, because its row waits until all of them were opened", () => {
    const { topics } = createContentCatalog("user-testing", committedLibrary);
    const free = topics
      .filter(({ access }) => access === "free")
      .flatMap(({ scenes }) => scenes.flatMap(({ phrases }) => phrases.map(({ id }) => id)));
    expect(Object.values(stallPhrases).filter((id) => !free.includes(id))).toEqual([]);
  });

  test("finds the seller's lines wherever they stand among the replies", async () => {
    expect((await catalogOf({ isTurned: true }).getStallTalk())?.lines.wait.meaning).toBe(
      "Wait a moment, please.",
    );
  });

  test.each([
    ["a phrase of the Learner is missing", { without: "can-i-pay-by-card" }],
    ["a phrase with a price is missing", { without: "one-mat" }],
    ["a phrase is a placeholder", { placeholder: "how-much" }],
    ["a line has a clip of one voice only", { silent: "thank-you" }],
  ])("is nowhere while %s", async (_reason, setup: Setup) => {
    const catalog = catalogOf(setup);
    expect(catalog.hasStallTalk).toBe(false);
    expect(await catalog.getStallTalk()).toBeUndefined();
  });

  test("reaches Learners only after the native spot-check of every Topic it takes a line from", () => {
    expect(
      catalogOf({ mode: "live", checked: ["first-days", "greetings", "sea"] }).hasStallTalk,
    ).toBe(true);
    expect(catalogOf({ mode: "live", checked: ["first-days", "greetings"] }).hasStallTalk).toBe(
      false,
    );
  });
});

interface Setup {
  readonly without?: string;
  readonly placeholder?: string;
  readonly silent?: string;
  readonly isTurned?: boolean;
  readonly checked?: readonly string[];
  readonly mode?: BuildMode;
}

const replies = {
  takeaway: ["Wait a moment, please.", "Do you want a spoon and fork?"],
  "can-i-pay-by-card": ["Yes, you can.", "I only take cash."],
  "how-much": ["Twenty baht.", "Which one?"],
  "thank-you": ["Come again!", "It's nothing."],
  "sorry-what": ["It's one hundred baht.", "Where are you going?"],
  "one-mat": ["Fifty baht.", "Would you like an umbrella too?"],
} as const;

function catalogOf({ checked = [], mode = "user-testing", ...setup }: Setup = {}) {
  const packs = [
    ["first-days", ["takeaway", "can-i-pay-by-card", "sorry-what"]],
    ["greetings", ["how-much", "thank-you"]],
    ["sea", ["one-mat"]],
  ] as const;
  return createContentCatalog(
    mode,
    libraryFrom(
      packs.map(([id, ids]) =>
        parseStudioPack(
          pack({
            id,
            prices: [],
            dishes: [],
            phrases: ids.filter((one) => one !== setup.without).map((one) => card(one, setup)),
            ...(checked.includes(id) ? { spotCheck: passed } : {}),
          }),
        ),
      ),
    ),
    [],
  );
}

function card(id: keyof typeof replies, { placeholder, silent, isTurned = false }: Setup) {
  const meanings = isTurned ? replies[id].toReversed() : replies[id];
  return {
    ...phraseCard({ status: id === placeholder ? "placeholder" : "generated" }),
    id,
    meaning: id,
    lines: { ...spoken, ...(id === silent ? { male: maleLine } : {}) },
    replyVariants: meanings.map((meaning) => ({ meaning, lines: spoken })),
  };
}

const clip = { url: "https://audio.streetthai.app/clip.mp3", source: "preview" };
const maleLine = {
  thai: "ครับ",
  particle: "kráp",
  syllables: [{ soundSpelling: "kráp", tone: "high" }],
};
const femaleLine = {
  thai: "ค่ะ",
  particle: "kâ",
  syllables: [{ soundSpelling: "kâ", tone: "falling" }],
};
const spoken = { male: { ...maleLine, clip }, female: { ...femaleLine, clip } };
