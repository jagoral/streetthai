import { describe, expect, test } from "vitest";
import {
  createContentCatalog,
  libraryFrom,
  parseStudioPack,
  stallChat,
  stallHelp,
  stallOthers,
  stallPhrases,
  stallWishes,
  type BuildMode,
} from "../index.ts";
import { committedLibrary } from "../committed.ts";
import { dish, pack, phraseCard } from "./builders.ts";

const passed = { passed: true, reviewer: "TFL reviewer", date: "2026-12-01" };

describe("the talk at the drinks stall", () => {
  test("has its lines and at least three prices in the library, each in both voices with every Word Meaning", async () => {
    const talk = await createContentCatalog("user-testing", committedLibrary).getStallTalk();
    expect(Object.values(talk?.lines ?? {}).map(({ meaning }) => meaning)).toEqual([
      "Less sweet, please.",
      "I don't want a bag.",
      "I'll pay in cash.",
      "No worries!",
      "Yes, please.",
      "No, thank you.",
      "That's right!",
      "No, it isn't.",
      "It's so hot today!",
      "I'm learning Thai.",
      "I'm here on holiday.",
      "Yes, I like it.",
      "I'll take it to go, please.",
      "How much is this?",
      "Can I pay by card?",
      "Thank you.",
      "Sorry, what was that?",
      "Please speak a bit slower.",
      "I only take cash.",
      "Yes, you can.",
      "Come again!",
      "Thank you!",
      "Sure, got it.",
      "Sure, okay.",
      "Sure.",
      "OK!",
      "Less sweet, right?",
      "Would you like a bag?",
      "Would you like a receipt?",
      "It really is!",
      "You're really good!",
      "Where are you from?",
      "Do you like Thailand?",
      "I'm so glad!",
      "Sorry, we're out.",
      "I'll speak slower.",
    ]);
    const prices = talk?.prices ?? [];
    const recorded = prices.map((price) => [price.baht, price.card.meaning]);
    expect(recorded.slice(0, 3)).toEqual([
      [20, "Twenty baht."],
      [30, "Thirty baht."],
      [50, "Fifty baht."],
    ]);
    expect([
      [60, "Sixty baht."],
      [70, "Seventy baht."],
    ]).toEqual(expect.arrayContaining(recorded.slice(3)));
    const drinks = talk?.drinks ?? [];
    expect(drinks.map(({ slug, card: { meaning } }) => [slug, meaning])).toEqual([
      ["thai-iced-tea", "One Thai iced tea, please."],
      ["mango-smoothie", "One mango smoothie, please."],
    ]);
    const cards = [
      ...Object.values(talk?.lines ?? {}),
      ...[...prices, ...drinks].map(({ card: said }) => said),
    ];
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
    const shown = [stallPhrases, stallHelp, stallWishes, stallChat].flatMap((ids) =>
      Object.values(ids),
    );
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
    expect(talk?.others.thanks.map(({ id }) => id)).toEqual(["takeaway", "how-much", "no-bag"]);
  });

  test("takes each price once its line is recorded", async () => {
    expect(await bahtOf({ without: ["one-coconut"] })).toEqual([20, 30, 50, 70]);
    expect(await bahtOf({})).toEqual([20, 30, 50, 60, 70]);
  });

  test("finds the seller's lines wherever they stand among the replies", async () => {
    expect((await catalogOf({ isTurned: true }).getStallTalk())?.lines.gotIt.meaning).toBe(
      "Sure, got it.",
    );
  });

  test.each([
    ["a phrase of the Learner is missing", { without: ["can-i-pay-by-card"] }],
    ["a drink has no recorded price", { unpriced: true }],
    ["a phrase is a placeholder", { placeholder: "how-much" }],
    ["a drink is missing", { withoutDrink: "mango-smoothie" }],
    ["a line has a clip of one voice only", { silent: "thank-you" }],
  ])("is nowhere while %s", async (_reason, setup: Setup) => {
    const catalog = catalogOf(setup);
    expect(catalog.hasStallTalk).toBe(false);
    expect(await catalog.getStallTalk()).toBeUndefined();
  });

  test("reaches Learners only after the native spot-check of every Topic it takes a line from", () => {
    expect(
      catalogOf({
        mode: "live",
        checked: ["first-days", "greetings", "street-food", "shopping", "sea", "food"],
      }).hasStallTalk,
    ).toBe(true);
    expect(catalogOf({ mode: "live", checked: ["first-days", "greetings"] }).hasStallTalk).toBe(
      false,
    );
  });
});

async function bahtOf(setup: Setup): Promise<readonly number[] | undefined> {
  return (await catalogOf(setup).getStallTalk())?.prices.map(({ baht }) => baht);
}

interface Setup {
  readonly without?: readonly string[];
  /** Whether the library lacks every price of the smoothie. */
  readonly unpriced?: boolean;
  readonly withoutDrink?: string;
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
  "sorry-what": ["Seventy baht.", "Where are you going?"],
  "check-bill": ["Thirty baht.", "Just a moment, please."],
  "one-coconut": ["Sixty baht.", "Would you like it cold?"],
  "one-mat": ["Fifty baht.", "Would you like an umbrella too?"],
  "less-sweet": ["Sure, got it.", "How sweet, in percent?"],
  "no-bag": ["Sure, okay.", "Would you like a receipt?"],
  "pay-cash": ["Sure, go ahead.", "Do you have small change?"],
  "yes-please": ["Sure.", "Here you are."],
  "no-thank-you": ["OK!", "Just have a look!"],
  "thats-right": ["OK!", "Good."],
  "it-isnt": ["Oh, sorry!", "Which one, then?"],
  "same-again": ["Less sweet, right?", "Which one?"],
  "no-worries": ["OK!", "I'm good."],
  "so-hot-today": ["It really is!", "I think it'll rain later."],
  "learning-thai": ["I'll speak slowly.", "You're really good!"],
  "on-holiday": ["Where are you from?", "How many days have you been here?"],
  "three-days": ["You speak really well!", "Do you like Thailand?"],
  "yes-i-like-it": ["Thank you!", "I'm so glad!"],
  "have-sunscreen": ["Yes, over here.", "Sorry, we're out."],
  "take-two": ["Same colour?", "Would you like a bag?"],
} as const;

function catalogOf({ checked = [], mode = "user-testing", ...setup }: Setup = {}) {
  const packs = [
    [
      "first-days",
      [
        "takeaway",
        "can-i-pay-by-card",
        "sorry-what",
        "less-sweet",
        "no-bag",
        "pay-cash",
        "learning-thai",
        "so-hot-today",
        "on-holiday",
        "three-days",
        "yes-i-like-it",
      ],
    ],
    [
      "greetings",
      [
        "how-much",
        "check-bill",
        "thank-you",
        "speak-slowly",
        "yes-please",
        "no-thank-you",
        "thats-right",
        "it-isnt",
        "no-worries",
      ],
    ],
    ["street-food", ["same-again"]],
    ["shopping", ["take-two", "have-sunscreen"]],
    ["sea", ["one-mat", "one-coconut"]],
    ["food", []],
  ] as const;
  return createContentCatalog(
    mode,
    libraryFrom(
      packs.map(([id, ids]) =>
        parseStudioPack(
          pack({
            id,
            prices: [],
            dishes:
              id === "food"
                ? ["thai-iced-tea", "mango-smoothie"]
                    .filter((slug) => slug !== setup.withoutDrink)
                    .map((slug) => ({ ...dish(), slug, sentences: spoken }))
                : [],
            phrases: ids
              .filter((one) => setup.without?.includes(one) !== true)
              .map((one) => card(one, setup)),
            ...(checked.includes(id) ? { spotCheck: passed } : {}),
          }),
        ),
      ),
    ),
    [],
  );
}

function card(
  id: keyof typeof replies,
  { placeholder, silent, unpriced = false, isTurned = false }: Setup,
) {
  const known = replies[id].filter((one) => !unpriced || !/^(Fifty|Sixty|Seventy) /.test(one));
  const meanings = isTurned ? known.toReversed() : known;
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
