import { describe, expect, test } from "vitest";
import {
  createContentCatalog,
  libraryFrom,
  parseStudioPack,
  stallHelp,
  stallOthers,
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
      "Sorry, what was that?",
      "Please speak a bit slower.",
      "Wait a moment, please.",
      "I only take cash.",
      "Yes, you can.",
      "Come again!",
      "Thank you!",
      "I'll speak slower.",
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

  test("shows only phrases that are free, because everybody can open it", () => {
    const { topics } = createContentCatalog("user-testing", committedLibrary);
    const free = topics
      .filter(({ access }) => access === "free")
      .flatMap(({ scenes }) => scenes.flatMap(({ phrases }) => phrases.map(({ id }) => id)));
    const shown = [stallPhrases, stallHelp].flatMap((ids) => Object.values(ids));
    expect(shown.filter((id) => !free.includes(id))).toEqual([]);
    expect(
      Object.values(stallOthers)
        .flat()
        .filter((id) => !free.includes(id)),
    ).toEqual([]);
  });

  test("has every wrong choice in the library, and never the line itself or the one just before it", async () => {
    const talk = await createContentCatalog("user-testing", committedLibrary).getStallTalk();
    const order = ["toGo", "askPrice", "askToPay", "thanks"] as const;
    for (const [at, own] of order.entries()) {
      const ids = talk?.others[own].map(({ id }) => id);
      expect(ids).toEqual(stallOthers[own]);
      expect(ids).not.toContain(stallPhrases[own]);
      const before = order.slice(Math.max(0, at - 1), at).map((line) => stallPhrases[line]);
      expect(ids?.filter((id) => before.some((one) => one === id))).toEqual([]);
    }
  });

  test("goes on without a wrong choice that the library lost", async () => {
    const talk = await catalogOf().getStallTalk();
    expect(talk?.others.thanks.map(({ id }) => id)).toEqual(["takeaway", "how-much"]);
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
  "thank-you": ["Come again!", "Thank you!"],
  "speak-slowly": ["I'll speak slower.", "Sure."],
  "sorry-what": ["It's one hundred baht.", "Where are you going?"],
  "one-mat": ["Fifty baht.", "Would you like an umbrella too?"],
} as const;

function catalogOf({ checked = [], mode = "user-testing", ...setup }: Setup = {}) {
  const packs = [
    ["first-days", ["takeaway", "can-i-pay-by-card", "sorry-what"]],
    ["greetings", ["how-much", "thank-you", "speak-slowly"]],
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
