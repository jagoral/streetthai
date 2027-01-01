import { describe, expect, test } from "vitest";
import { tones } from "@streetthai/ui";
import {
  buildUpSchema,
  dishSchema,
  particlesByVoice,
  phraseCardSchema,
  phraseLineSchema,
  priceItemSchema,
  replyVariantSchema,
  studioPackSchema,
  syllableSchema,
  wordCardSchema,
} from "../index.ts";
import {
  dish,
  femaleLine,
  femaleStatementLine,
  maleLine,
  malePriceLine,
  pack,
  phraseCard,
  priceItem,
} from "./builders.ts";

describe("phraseCardSchema", () => {
  test("parses a card with a line per voice and defaults joinsNext to false", () => {
    const card = phraseCardSchema.parse(phraseCard());
    expect(card.lines.male.particle).toBe("kráp");
    expect(card.lines.female.particle).toBe("ká");
    expect(card.lines.male.syllables[0]).toEqual({
      soundSpelling: "jɔ̀ɔt",
      tone: "low",
      joinsNext: false,
    });
    expect(card.lines.male.clip).toBeUndefined();
  });

  test("accepts a clip per voice with its source", () => {
    const card = phraseCardSchema.parse(
      phraseCard({
        lines: {
          male: { ...maleLine, clip: { url: "/audio/m.mp3", source: "preview" } },
          female: { ...femaleStatementLine, clip: { url: "/audio/f.mp3", source: "studio" } },
        },
      }),
    );
    expect(card.lines.male.clip).toEqual({ url: "/audio/m.mp3", source: "preview" });
    expect(card.lines.female.clip?.source).toBe("studio");
  });

  test("rejects a clip source other than preview or studio", () => {
    const result = phraseCardSchema.safeParse(
      phraseCard({
        lines: {
          male: { ...maleLine, clip: { url: "/m.mp3", source: "tts" } },
          female: femaleLine,
        },
      }),
    );
    expect(result.success).toBe(false);
  });

  test("rejects a review status outside placeholder, generated and audited", () => {
    expect(phraseCardSchema.safeParse(phraseCard({ status: "draft" })).success).toBe(false);
    for (const status of ["placeholder", "generated", "audited"]) {
      expect(phraseCardSchema.safeParse(phraseCard({ status })).success).toBe(true);
    }
  });

  test("rejects a male line that ends with kâ or ká", () => {
    for (const line of [femaleLine, femaleStatementLine]) {
      const result = phraseCardSchema.safeParse(
        phraseCard({ lines: { male: line, female: femaleLine } }),
      );
      expect(result.success).toBe(false);
      expect(result.error?.issues[0]?.path).toEqual(["lines", "male", "particle"]);
    }
  });

  test("rejects a card without a line in each voice", () => {
    const result = phraseCardSchema.safeParse(phraseCard({ lines: { male: maleLine } }));
    expect(result.error?.issues.map((issue) => issue.path.join("."))).toEqual(["lines.female"]);
  });

  test("rejects a female line that ends with kráp", () => {
    const result = phraseCardSchema.safeParse(
      phraseCard({ lines: { male: maleLine, female: maleLine } }),
    );
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["lines", "female", "particle"]);
  });

  test("accepts both kâ and ká on a female line", () => {
    for (const female of [femaleLine, femaleStatementLine]) {
      expect(
        phraseCardSchema.safeParse(phraseCard({ lines: { male: maleLine, female } })).success,
      ).toBe(true);
    }
  });

  test("rejects a line whose Thai or Sound Spelling lacks its particle", () => {
    const wrongThai = { ...femaleStatementLine, thai: femaleLine.thai };
    const thaiResult = phraseCardSchema.safeParse(
      phraseCard({ lines: { male: maleLine, female: wrongThai } }),
    );
    expect(thaiResult.error?.issues.map((issue) => issue.path.join("."))).toEqual([
      "lines.female.thai",
    ]);

    const wrongSyllables = { ...femaleLine, syllables: femaleStatementLine.syllables };
    const syllableResult = phraseCardSchema.safeParse(
      phraseCard({ lines: { male: maleLine, female: wrongSyllables } }),
    );
    expect(syllableResult.error?.issues.map((issue) => issue.path.join("."))).toEqual([
      "lines.female.syllables",
    ]);
  });

  test("rejects Thai that only carries the particle as a substring inside another Thai word", () => {
    const substringThai = { ...femaleLine, thai: "คะแนนเต็ม" };
    const result = phraseCardSchema.safeParse(
      phraseCard({ lines: { male: maleLine, female: substringThai } }),
    );
    expect(result.error?.issues.map((issue) => issue.path.join("."))).toEqual([
      "lines.female.thai",
    ]);
  });

  test("allows each voice exactly the particles chapter 06 pairs with it", () => {
    expect(particlesByVoice).toEqual({ male: ["kráp"], female: ["kâ", "ká"] });
  });
});

describe("Reply Variants", () => {
  const reply = { meaning: "Scan or cash?", lines: { male: malePriceLine, female: femaleLine } };

  test("defaults to none, so cards without replies still parse", () => {
    expect(phraseCardSchema.parse(phraseCard()).replyVariants).toEqual([]);
  });

  test("holds a line per vendor voice, with an optional particle and clip", () => {
    const { particle: _particle, ...bare } = malePriceLine;
    const male = { ...bare, clip: { url: "/r.mp3", source: "preview" } };
    const card = phraseCardSchema.parse(
      phraseCard({ replyVariants: [{ ...reply, lines: { ...reply.lines, male } }] }),
    );
    expect(card.replyVariants[0]?.lines.male.particle).toBeUndefined();
    expect(card.replyVariants[0]?.lines.male.clip?.url).toBe("/r.mp3");
  });

  test("rejects a reply whose particle does not match its voice", () => {
    const swapped = { ...reply, lines: { male: femaleLine, female: femaleLine } };
    const result = phraseCardSchema.safeParse(phraseCard({ replyVariants: [swapped] }));
    expect(result.error?.issues.map((issue) => issue.path.join("."))).toEqual([
      "replyVariants.0.lines.male.particle",
    ]);
  });
});

describe("syllableSchema", () => {
  test("accepts exactly the five tones from @streetthai/ui", () => {
    for (const tone of tones) {
      expect(syllableSchema.safeParse({ soundSpelling: "maa", tone }).success).toBe(true);
    }
    expect(syllableSchema.safeParse({ soundSpelling: "maa", tone: "neutral" }).success).toBe(false);
  });
});

describe("priceItemSchema", () => {
  test("parses an amount in baht with a line in one voice and its optional clip", () => {
    const item = priceItemSchema.parse(
      priceItem({
        lines: { male: { ...malePriceLine, clip: { url: "/audio/95-m.mp3", source: "preview" } } },
      }),
    );
    expect(item.amount).toBe(95);
    expect(item.lines.female).toBeUndefined();
    expect(item.lines.male?.particle).toBe("kráp");
    expect(item.lines.male?.clip?.url).toBe("/audio/95-m.mp3");
  });

  test("accepts a line in each voice", () => {
    const female = { ...femaleStatementLine, clip: { url: "/f.mp3", source: "preview" } };
    const item = priceItemSchema.parse(priceItem({ lines: { male: malePriceLine, female } }));
    expect(item.lines.female?.clip?.url).toBe("/f.mp3");
  });

  test("accepts a vendor price line without a polite particle", () => {
    const bareVendorLine = {
      thai: "สี่สิบบาท",
      syllables: [
        { soundSpelling: "sìi", tone: "low" },
        { soundSpelling: "sìp", tone: "low" },
        { soundSpelling: "bàat", tone: "low" },
      ],
      clip: { url: "/audio/40-m.mp3", source: "preview" },
    };
    const item = priceItemSchema.parse(priceItem({ amount: 40, lines: { male: bareVendorLine } }));
    expect(item.lines.male?.particle).toBeUndefined();
    expect(item.lines.male?.clip?.url).toBe("/audio/40-m.mp3");
  });

  test("rejects a price with no line", () => {
    const result = priceItemSchema.safeParse(priceItem({ lines: {} }));
    expect(result.error?.issues.map((issue) => issue.path.join("."))).toEqual(["lines"]);
  });

  test("rejects a male clip on a line that carries a female particle", () => {
    const result = priceItemSchema.safeParse(
      priceItem({
        lines: { male: { ...femaleStatementLine, clip: { url: "/m.mp3", source: "preview" } } },
      }),
    );
    expect(result.error?.issues.map((issue) => issue.path.join("."))).toEqual([
      "lines.male.particle",
    ]);
  });

  test("rejects a voice outside male and female", () => {
    expect(priceItemSchema.safeParse(priceItem({ lines: { child: malePriceLine } })).success).toBe(
      false,
    );
  });

  test("rejects a non-positive or fractional amount", () => {
    expect(priceItemSchema.safeParse(priceItem({ amount: 0 })).success).toBe(false);
    expect(priceItemSchema.safeParse(priceItem({ amount: 9.5 })).success).toBe(false);
  });
});

describe("dishSchema", () => {
  test("parses a dish with one Thai sentence per particle", () => {
    const parsed = dishSchema.parse(dish());
    expect(parsed.sentences.male.particle).toBe("kráp");
    expect(parsed.sentences.female.particle).toBe("kâ");
    expect(parsed.sentences.male.thai).not.toBe(parsed.sentences.female.thai);
  });

  test("accepts a clip on each sentence", () => {
    const { male, female } = dish().sentences;
    const clip = { url: "/d.mp3", source: "preview" };
    const parsed = dishSchema.parse(dish({ sentences: { male: { ...male, clip }, female } }));
    expect(parsed.sentences.male.clip).toEqual(clip);
  });

  test("rejects a dish whose sentence particle does not match its voice", () => {
    const swapped = dish({
      sentences: { male: dish().sentences.female, female: dish().sentences.male },
    });
    expect(dishSchema.safeParse(swapped).success).toBe(false);
  });

  test("rejects a slug that is not lowercase kebab case", () => {
    expect(dishSchema.safeParse(dish({ slug: "Pad Kra Pao" })).success).toBe(false);
  });

  test.each([undefined, "", "grilled chicken", "G".repeat(161)])(
    "rejects a dish described as %j",
    (description) => {
      expect(dishSchema.safeParse(dish({ description })).success).toBe(false);
    },
  );

  test("may have a note, which is one sentence", () => {
    expect(dishSchema.safeParse(dish({ note: "The egg is extra." })).success).toBe(true);
    for (const note of ["", "no capital letter.", "No full stop", `${"G".repeat(120)}.`]) {
      expect(dishSchema.safeParse(dish({ note })).success).toBe(false);
    }
  });
});

test.each([
  ["a start missing", { starts: [0, 0.5], ends: [0.4, 0.8, 0.9, 1], length: 2 }],
  ["two starts at one moment", { starts: [0, 0, 1, 1.5], ends: [0, 1, 1.5, 2], length: 2 }],
  ["a syllable that overlaps the next", { starts: [0, 1, 2, 3], ends: [1.1, 2, 3, 4], length: 4 }],
  ["a syllable past the end", { starts: [0, 1, 2, 3], ends: [1, 2, 3, 4], length: 3.5 }],
])("rejects a clip timing with %s", (_problem, timing) => {
  const clip = { url: "clip.mp3", source: "preview", timing };
  expect(phraseLineSchema.safeParse({ ...maleLine, clip }).success).toBe(false);
});

test("accepts a clip timing with pauses", () => {
  const timing = { starts: [0.1, 0.5, 1, 1.5], ends: [0.4, 1, 1.4, 1.9], length: 2 };
  const clip = { url: "clip.mp3", source: "preview", timing };
  expect(phraseLineSchema.parse({ ...maleLine, clip }).clip?.timing).toEqual(timing);
});

describe("Cues, Word Meanings and Build-ups", () => {
  const reply = { meaning: "Scan or cash?", lines: { male: malePriceLine, female: femaleLine } };
  const cue = "A friend shows you their new puppy";

  test("a reaction has a Cue in place of Reply Variants", () => {
    expect(phraseCardSchema.parse(phraseCard({ cue })).cue).toBe(cue);
    const both = phraseCardSchema.safeParse(phraseCard({ cue, replyVariants: [reply] }));
    expect(both.error?.issues.map((issue) => issue.path.join("."))).toEqual(["cue"]);
    expect(phraseCardSchema.safeParse(phraseCard({ cue: "น่ารัก" })).success).toBe(false);
  });

  test("a card has two Reply Variants at most", () => {
    const three = phraseCard({ replyVariants: [reply, reply, reply] });
    expect(phraseCardSchema.safeParse(three).success).toBe(false);
  });

  test("a line has one Word Meaning per word, counting a hyphenated word once and no particle", () => {
    const syllables = [
      { soundSpelling: "dtà", tone: "low", joinsNext: true },
      { soundSpelling: "làat", tone: "low" },
      { soundSpelling: "kráp", tone: "high" },
    ];
    const line = { thai: "ตลาดครับ", particle: "kráp", syllables };
    const parse = (wordMeanings: readonly string[]) =>
      phraseLineSchema.safeParse({ ...line, wordMeanings }).success;
    expect([parse(["market"]), parse([]), parse(["market", "politely"]), parse(["ตลาด"])]).toEqual([
      true,
      false,
      false,
      false,
    ]);
  });

  test("a Reply Variant may have Word Meanings, one per word and none for the particle", () => {
    const syllables = [
      { soundSpelling: "dtà", tone: "low", joinsNext: true },
      { soundSpelling: "làat", tone: "low" },
      { soundSpelling: "bpìt", tone: "low" },
      { soundSpelling: "kráp", tone: "high" },
    ];
    const male = { thai: "ตลาดปิดครับ", particle: "kráp", syllables };
    const parse = (words: object) =>
      replyVariantSchema.safeParse({
        meaning: "The market is closed.",
        lines: { male: { ...male, ...words }, female: femaleLine },
      }).success;
    expect([
      parse({}),
      parse({ wordMeanings: ["market", "closed"] }),
      parse({ wordMeanings: ["market"] }),
      parse({ wordMeanings: ["market", "closed", "politely"] }),
    ]).toEqual([true, true, false, false]);
  });

  test("a Build-up starts with a word, ends on a phrase and has 3 to 5 steps", () => {
    const word = { word: "eat" };
    const phrase = { phrase: "lets-go-eat" };
    expect(parses([word, word, phrase])).toBe(true);
    expect(parses([word, phrase, phrase, word, phrase])).toBe(true);
    expect(parses([word, phrase])).toBe(false);
    expect(parses([word, word, word, word, word, phrase])).toBe(false);
    expect(parses([phrase, word, phrase])).toBe(false);
    expect(parses([word, phrase, word])).toBe(false);
    expect(parses([word, { ...word, ...phrase }, phrase])).toBe(false);
  });

  test("a pack without words or Build-ups still parses, and a word may stand without a particle", () => {
    expect(studioPackSchema.parse(pack())).toMatchObject({ words: [], buildUps: [] });
    const { particle: _particle, ...bare } = maleLine;
    const word = { id: "eat", status: "generated", meaning: "To eat" };
    expect(wordCardSchema.safeParse({ ...word, lines: { male: bare, female: bare } }).success).toBe(
      true,
    );
  });

  test.each([
    ["one that both say", { male: maleLine, female: femaleLine }, []],
    ["one that only a woman says", { female: femaleLine }, []],
    ["one that only a man says", { male: maleLine }, []],
    ["one that nobody says", {}, ["lines"]],
    ["a man's line with a woman's ending", { male: femaleLine }, ["lines.male.particle"]],
  ])("a word is %s", (_who, lines, wrong) => {
    const word = { id: "sounds-good", status: "generated", meaning: "Sounds good!", lines };
    const issues = wordCardSchema.safeParse(word).error?.issues ?? [];
    expect(issues.map(({ path }) => path.join("."))).toEqual(wrong);
  });
});

function parses(steps: readonly object[]): boolean {
  return buildUpSchema.safeParse({ id: "eat", steps }).success;
}
