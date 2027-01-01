import { describe, expect, test } from "vitest";
import {
  checkLibrary,
  createContentCatalog,
  hasBothVoices,
  libraryFrom,
  lineWords,
  matchWords,
  parseStudioPack,
  type PhraseAccess,
  type StudioPack,
  type WordedLine,
} from "../index.ts";
import { pack, phraseCard, scene, topic } from "./builders.ts";

const clip = { url: "/clip.mp3", source: "preview" } as const;

const can = { soundSpelling: "dâai", tone: "falling" } as const;
const orNot = { soundSpelling: "mái", tone: "high" } as const;
const pay = { soundSpelling: "jàai", tone: "low" } as const;
const scan = [
  { soundSpelling: "sà", tone: "low", joinsNext: true },
  { soundSpelling: "gɛɛn", tone: "mid" },
] as const;
const krap = { soundSpelling: "kráp", tone: "high" } as const;
const ka = { soundSpelling: "ká", tone: "high" } as const;

const steps = [
  word("build-can", "can", [can], ["can"]),
  word("build-can-i", "Can I?", [can, orNot], ["can", "yes or no?"]),
  word("build-can-i-pay", "Can I pay?", [pay, can, orNot], ["pay", "can", "yes or no?"]),
];

const payByScan = phraseCard({
  id: "pay-by-scan",
  meaning: "Can I pay by scanning a QR code?",
  lines: {
    male: {
      thai: "สแกนจ่ายได้ไหมครับ",
      particle: "kráp",
      syllables: [...scan, pay, can, orNot, krap],
      wordMeanings: ["scan", "pay", "can", "yes or no?"],
      clip,
    },
    female: {
      thai: "สแกนจ่ายได้ไหมคะ",
      particle: "ká",
      syllables: [...scan, pay, can, orNot, ka],
      wordMeanings: ["scan", "pay", "can", "yes or no?"],
      clip,
    },
  },
});

const canBuildUp = {
  id: "build-up-can",
  steps: [...steps.map(({ id }) => ({ word: id })), { phrase: "pay-by-scan" }],
};

function word(
  id: string,
  meaning: string,
  syllables: readonly object[],
  wordMeanings: readonly string[],
) {
  const line = { thai: "จ่ายได้ไหม", syllables, wordMeanings, clip };
  return { id, status: "generated", meaning, lines: { male: line, female: line } };
}

interface Built {
  readonly access?: PhraseAccess;
  readonly words?: readonly object[];
  readonly phrases?: readonly Record<string, unknown>[];
  readonly buildUps?: readonly object[];
}

function firstDays({
  access = "free",
  words = steps,
  phrases = [phraseCard({ id: "how-much" }), payByScan],
  buildUps = [canBuildUp],
}: Built = {}): StudioPack {
  return parseStudioPack(
    pack({
      id: access === "free" ? "first-days" : "shopping",
      phrases,
      topic: topic({
        access,
        scenes: [
          scene({ id: "arrive", phrases: [phrases[0]?.["id"]] }),
          scene({ id: "snack", phrases: phrases.slice(1).map(({ id }) => id) }),
        ],
      }),
      prices: [],
      dishes: [],
      words,
      buildUps,
    }),
  );
}

function catalogOf(...packs: readonly StudioPack[]) {
  return createContentCatalog("user-testing", libraryFrom(packs));
}

const rowsOf = (catalog: ReturnType<typeof catalogOf>) =>
  catalog.topics.flatMap(({ scenes }) =>
    scenes.map(({ id, buildUps }) => [id, buildUps.map((buildUp) => buildUp.id)]),
  );

describe("a Build-up in the catalog", () => {
  test("stands on the Scene of its last phrase, named by its verb, before its pack is loaded", () => {
    const [arrive, snack] = catalogOf(firstDays()).topics[0]?.scenes ?? [];
    expect(arrive?.buildUps).toEqual([]);
    expect(snack?.buildUps).toMatchObject([
      {
        id: "can",
        meaning: "can",
        topicId: "first-days",
        access: "free",
        phrase: { id: "pay-by-scan" },
        tones: {
          male: ["falling", "high", "low", "low"],
          female: ["falling", "high", "low", "low"],
        },
      },
    ]);
  });

  test("loads its lines in order and the Phrase Card it ends on", async () => {
    const buildUp = await catalogOf(firstDays()).getBuildUp("can");
    expect(buildUp?.steps.map(({ meaning }) => meaning)).toEqual([
      "can",
      "Can I?",
      "Can I pay?",
      "Can I pay by scanning a QR code?",
    ]);
    expect(buildUp?.card).toMatchObject({ id: "pay-by-scan", topicId: "first-days" });
    expect(await catalogOf(firstDays()).getBuildUp("eat")).toBeUndefined();
  });

  test("of a paid Topic needs the Thailand Pass", () => {
    const [, snack] = catalogOf(firstDays({ access: "pass" })).topics[0]?.scenes ?? [];
    expect(snack?.buildUps[0]?.access).toBe("pass");
  });

  test.each([
    ["a step without a clip", steps.map(withoutClip)],
    ["a step that is a placeholder", steps.map((step) => ({ ...step, status: "placeholder" }))],
  ])("is nowhere while it has %s", async (_reason, words) => {
    const catalog = catalogOf(firstDays({ words }));
    expect(rowsOf(catalog)).toEqual([
      ["arrive", []],
      ["snack", []],
    ]);
    expect(await catalog.getBuildUp("can")).toBeUndefined();
    expect((await catalog.loadTopic("first-days"))?.phrases).toHaveLength(2);
  });

  test("may say a line that another Topic has", async () => {
    const words = parseStudioPack(
      pack({ id: "words", phrases: [], prices: [], dishes: [], words: steps }),
    );
    const catalog = catalogOf(firstDays({ words: [] }), words);
    expect((await catalog.getBuildUp("can"))?.steps).toHaveLength(4);
  });
});

test("a library whose Build-up says a line that no pack has is refused in every build", () => {
  expect(() => checkLibrary("internal", [firstDays({ words: steps.slice(1) })])).toThrow(
    "The Build-up build-up-can says build-can, which no pack has.",
  );
  expect(() => checkLibrary("internal", [firstDays()])).not.toThrow();
});

describe("the words of a line", () => {
  const { phrases } = firstDays();
  const line = phrases[1]?.lines;

  test("join their syllables and take their meanings, and the particle has none", () => {
    expect(line && spelled(line.male)).toEqual([
      [0, "sà-gɛɛn", "scan"],
      [2, "jàai", "pay"],
      [3, "dâai", "can"],
      [4, "mái", "yes or no?"],
      [5, "kráp", "particle"],
    ]);
    const { wordMeanings: _meanings, ...bare } = line?.male ?? { syllables: [] };
    expect(lineWords(bare).map(({ meaning }) => meaning)).toEqual(Array(5).fill(undefined));
  });

  test("are the same words in the next step, also behind a new one, and new ones match nothing", () => {
    const [, second, third] = firstDays().words.filter(hasBothVoices);
    if (second === undefined || third === undefined || line === undefined) throw new TypeError();
    const [two, three, four] = [second.lines.male, third.lines.male, line.male].map(lineWords);
    if (two === undefined || three === undefined || four === undefined) throw new TypeError();
    expect(matchWords(two, three)).toEqual([undefined, 0, 1]);
    expect(matchWords(three, four)).toEqual([undefined, 0, 1, 2, undefined]);
    expect(matchWords(four, three)).toEqual([1, 2, 3]);
  });

  test("said twice are matched once each, and kâ that becomes ká is one word", () => {
    const twice = lineWords({
      syllables: [syllable("mâak", "falling"), syllable("mâak", "falling")],
    });
    expect(matchWords(twice.slice(0, 1), twice)).toEqual([0, undefined]);
    const statement = lineWords({ particle: "kâ", syllables: [syllable("kâ", "falling")] });
    const question = lineWords({ particle: "ká", syllables: [syllable("ká", "high")] });
    expect(matchWords(statement, question)).toEqual([0]);
  });
});

function spelled(line: WordedLine) {
  return lineWords(line).map(({ from, syllables, meaning, isParticle }) => [
    from,
    syllables.map(({ soundSpelling }) => soundSpelling).join("-"),
    isParticle ? "particle" : meaning,
  ]);
}

function syllable(soundSpelling: string, tone: "falling" | "high") {
  return { soundSpelling, tone, joinsNext: false };
}

function withoutClip(step: (typeof steps)[number]) {
  const { clip: _clip, ...line } = step.lines.male;
  return { ...step, lines: { male: step.lines.male, female: line } };
}
