import { describe, expect, test } from "vitest";
import { tones } from "@streetthai/ui";
import {
  dishSchema,
  particlesByVoice,
  phraseCardSchema,
  priceItemSchema,
  syllableSchema,
} from "../index.ts";
import {
  dish,
  femaleLine,
  femaleStatementLine,
  maleLine,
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

  test("allows each voice exactly the particles chapter 06 pairs with it", () => {
    expect(particlesByVoice).toEqual({ male: ["kráp"], female: ["kâ", "ká"] });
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
  test("parses an amount in baht with Thai, Sound Spelling and optional voice clips", () => {
    const item = priceItemSchema.parse(
      priceItem({ clips: { female: { url: "/audio/95-f.mp3", source: "preview" } } }),
    );
    expect(item.amount).toBe(95);
    expect(item.clips.male).toBeUndefined();
    expect(item.clips.female?.url).toBe("/audio/95-f.mp3");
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

  test("rejects a dish whose sentence particle does not match its voice", () => {
    const swapped = dish({
      sentences: { male: dish().sentences.female, female: dish().sentences.male },
    });
    expect(dishSchema.safeParse(swapped).success).toBe(false);
  });

  test("rejects a slug that is not lowercase kebab case", () => {
    expect(dishSchema.safeParse(dish({ slug: "Pad Kra Pao" })).success).toBe(false);
  });
});
