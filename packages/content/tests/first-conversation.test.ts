import { describe, expect, test } from "vitest";
import {
  buildModes,
  createContentCatalog,
  libraryFrom,
  parseStudioPack,
  type BuildMode,
} from "../index.ts";
import { pack, phraseCard } from "./builders.ts";

const clip = { url: "https://audio.streetthai.app/clip.mp3", source: "preview" };
const passed = { passed: true, reviewer: "TFL reviewer", date: "2026-12-01" };

describe("the first conversation", () => {
  test("has every fixed line, with Word Meanings also under what the neighbour says", async () => {
    const conversation = await catalogOf().getFirstConversation();
    expect(conversation?.lines.hello.id).toBe("hello");
    expect(conversation?.lines.myName.id).toBe("my-name-sam");
    expect(conversation?.lines.beeName).toMatchObject({
      meaning: "My name's Bee.",
      lines: { female: { wordMeanings: ["name", "Bee"] }, male: { wordMeanings: ["name", "Bee"] } },
    });
    expect(conversation?.lines.askCountry.lines.male.wordMeanings).toEqual([
      "come",
      "from",
      "where",
    ]);
    expect(conversation?.lines.niceToMeetYouToo.meaning).toBe("Nice to meet you too.");
  });

  test("offers the countries and the occupations in their order, however the pack lists them", async () => {
    const conversation = await catalogOf({
      words: [country("from-the-us"), country("from-france")],
    }).getFirstConversation();
    expect(conversation?.countries.map(({ id }) => id)).toEqual([
      "from-france",
      "from-uk",
      "from-the-us",
    ]);
    expect(conversation?.occupations.map(({ id }) => id)).toEqual(["work-online", "studying"]);
  });

  test("keeps the further countries apart, and those without clips out", async () => {
    const conversation = await catalogOf({
      words: [
        country("from-spain"),
        country("from-ireland"),
        country("from-italy", { lines: { ...spoken(2), female: line(2, "female", false) } }),
      ],
    }).getFirstConversation();
    expect(conversation?.countries.map(({ id }) => id)).toEqual(["from-uk"]);
    expect(conversation?.moreCountries.map(({ id }) => id)).toEqual(["from-ireland", "from-spain"]);
  });

  test("keeps the further jobs apart, in their order, and those without clips out", async () => {
    const conversation = await catalogOf({
      words: [
        country("my-own-business"),
        country("im-a-nurse"),
        country("im-a-chef", { lines: { ...spoken(2), female: line(2, "female", false) } }),
      ],
    }).getFirstConversation();
    expect(conversation?.occupations.map(({ id }) => id)).toEqual(["work-online", "studying"]);
    expect(conversation?.moreOccupations.map(({ id }) => id)).toEqual([
      "im-a-nurse",
      "my-own-business",
    ]);
  });

  test("has no further jobs while only one has its clips, as the teacher, who is a phrase", async () => {
    const words = [country("im-a-teacher"), country("im-a-nurse", { lines: spoken(2, false) })];
    const conversation = await catalogOf({ words }).getFirstConversation();
    expect(conversation?.moreOccupations).toEqual([]);
  });

  test("leaves out a country that has a clip of one voice only, or is a placeholder", async () => {
    const conversation = await catalogOf({
      words: [
        country("from-france", { lines: { ...spoken(2), female: line(2, "female", false) } }),
        country("from-japan", { status: "placeholder" }),
      ],
    }).getFirstConversation();
    expect(conversation?.countries.map(({ id }) => id)).toEqual(["from-uk"]);
  });

  test.each([
    ["the greeting is missing", { greeting: [] }],
    ["the greeting has no clips", { greeting: [card("hello", 1, { lines: spoken(1, false) })] }],
    ["a phrase is missing", { without: "what-do-you-do" }],
    ["the example country is missing", { without: "from-uk" }],
    ["no occupation is there", { without: ["work-online", "studying"] }],
    [
      "a phrase is a placeholder",
      {
        change: card("nice-to-meet-you", 2, { status: "placeholder", replyVariants: [niceToo()] }),
      },
    ],
    ["the neighbour's reply is missing", { change: card("whats-your-name", 2) }],
    [
      "the neighbour's reply has a clip of one voice only",
      {
        change: card("nice-to-meet-you", 2, {
          replyVariants: [{ ...niceToo(), lines: { ...spoken(1), male: line(1, "male", false) } }],
        }),
      },
    ],
    [
      "the neighbour's reply has other words than its Word Meanings",
      {
        change: card("nice-to-meet-you", 2, {
          replyVariants: [{ ...niceToo(), lines: spoken(3) }],
        }),
      },
    ],
  ])("is nowhere while %s", async (_reason, setup: Setup) => {
    const catalog = catalogOf(setup);
    expect(catalog.hasFirstConversation).toBe(false);
    expect(await catalog.getFirstConversation()).toBeUndefined();
  });

  test("is there when all its lines are, and says so without loading a pack", () => {
    expect(catalogOf().hasFirstConversation).toBe(true);
  });

  test("reaches Learners only after the native spot-check of both Topics", () => {
    expect(seenIn({})).not.toContain("live");
    expect(seenIn({ spotCheck: passed })).toContain("live");
    expect(seenIn({ spotCheck: passed, greetingSpotCheck: null })).not.toContain("live");
  });
});

interface Setup {
  readonly greeting?: readonly object[];
  readonly without?: string | readonly string[];
  readonly change?: PhraseBuild;
  readonly words?: readonly object[];
  readonly spotCheck?: object;
  readonly greetingSpotCheck?: object | null;
  readonly mode?: BuildMode;
}

type PhraseBuild = ReturnType<typeof card>;

function catalogOf({
  greeting = [card("hello", 1)],
  without = [],
  change,
  words = [],
  spotCheck,
  greetingSpotCheck = spotCheck,
  mode = "user-testing",
}: Setup = {}) {
  const phrases = [
    card("my-name-sam", 2, {
      replyVariants: [
        { meaning: "Sam? Nice to meet you.", lines: spoken(3) },
        { meaning: "Where are you from?", lines: spoken(3) },
      ],
    }),
    card("whats-your-name", 2, {
      replyVariants: [{ meaning: "My name's Bee.", lines: spoken(2) }],
    }),
    card("what-do-you-do", 2),
    card("nice-to-meet-you", 2, { replyVariants: [niceToo()] }),
    card("from-uk", 3),
    card("studying", 1),
    card("work-online", 2),
  ]
    .filter(({ id }) => ![without].flat().includes(id))
    .map((phrase) => (phrase.id === change?.id ? change : phrase));
  const bare = { prices: [], dishes: [] };
  const greetings = pack({
    ...bare,
    id: "greetings",
    phrases: greeting.map((phrase) => ({ ...phrase })),
    ...(greetingSpotCheck === undefined ? {} : { spotCheck: greetingSpotCheck }),
  });
  const introducing = pack({
    ...bare,
    id: "introducing-yourself",
    phrases,
    words,
    ...(spotCheck === undefined ? {} : { spotCheck }),
  });
  return createContentCatalog(
    mode,
    libraryFrom([parseStudioPack(greetings), parseStudioPack(introducing)]),
    [],
  );
}

/** The builds that show the conversation. */
function seenIn(setup: Setup): readonly BuildMode[] {
  return buildModes.filter((mode) => catalogOf({ ...setup, mode }).hasFirstConversation);
}

function card(id: string, words: number, overrides: Record<string, unknown> = {}) {
  return { ...phraseCard({ meaning: id, lines: spoken(words), ...overrides }), id };
}

function country(id: string, overrides: object = {}) {
  return { id, status: "generated", meaning: id, lines: spoken(3), ...overrides };
}

function niceToo() {
  return { meaning: "Nice to meet you too.", lines: spoken(1) };
}

function spoken(words: number, isVoiced = true) {
  return { male: line(words, "male", isVoiced), female: line(words, "female", isVoiced) };
}

/** A line of so many words of one syllable, and the polite word. */
function line(words: number, voice: "male" | "female", isVoiced = true) {
  const particle = voice === "male" ? "kráp" : "kâ";
  const tone = voice === "male" ? "high" : "falling";
  return {
    thai: voice === "male" ? "ครับ" : "ค่ะ",
    particle,
    syllables: [
      ...Array.from({ length: words }, () => ({ soundSpelling: "maa", tone: "mid" })),
      { soundSpelling: particle, tone },
    ],
    ...(isVoiced ? { clip } : {}),
  };
}
