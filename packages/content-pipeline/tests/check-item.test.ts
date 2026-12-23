import { describe, expect, test } from "vitest";
import { checkDish, checkPhrase, checkPrice, numberReadings, type PhraseBrief } from "../index.ts";
import {
  femaleQuestion,
  femaleSoftened,
  femaleSoftenedWrong,
  femaleStatement,
  fortyBaht,
  generated,
  generatedDish,
  generatedPrice,
  marketDish,
  maleLine,
  questionBrief,
  questionReply,
  statementBrief,
  vendorReply,
} from "./builders.ts";

describe("checkPhrase", () => {
  test("turns a sound generation into a generated Phrase Card with joined syllables", () => {
    const check = checkPhrase(statementBrief, generated());
    expect(check).toMatchObject({
      ok: true,
      item: {
        id: "stop-here",
        status: "generated",
        lines: {
          male: {
            thai: "จอดตลาดครับ",
            particle: "kráp",
            syllables: [
              { soundSpelling: "jɔ̀ɔt", tone: "low", joinsNext: false },
              { soundSpelling: "dtà", tone: "low", joinsNext: true },
              { soundSpelling: "làat", tone: "low", joinsNext: false },
              { soundSpelling: "kráp", tone: "high", joinsNext: false },
            ],
          },
          female: { thai: "จอดตลาดค่ะ", particle: "kâ" },
        },
        replyVariants: [
          { meaning: "By the market.", lines: { male: { thai: "จอด ตลาด" } } },
          { lines: { male: { particle: "kráp" }, female: { particle: "ká" } } },
        ],
      },
    });
  });

  test("allows a thank-you, which only contains the banned bare pronoun", () => {
    const male = withWord("ขอบคุณ", "kɔ̀ɔp", "low");
    expect(checkPhrase(statementBrief, generated({ male })).ok).toBe(true);
  });

  test.each([
    ["ká on a question", questionBrief, femaleQuestion, true],
    ["kâ on a question", questionBrief, femaleStatement, false],
    ["ká on a statement", statementBrief, femaleQuestion, false],
    ["ká after ná on a statement", statementBrief, femaleSoftened, true],
    ["kâ after ná on a statement", statementBrief, femaleSoftenedWrong, false],
    ["kráp", statementBrief, maleLine, false],
  ] satisfies [string, PhraseBrief, object, boolean][])(
    "judges a female line that ends with %s",
    (_name, brief, female, ok) => {
      expect(checkPhrase(brief, generated({ female })).ok).toBe(ok);
    },
  );

  test.each([
    ["not JSON", "Here is your phrase"],
    ["a missing voice", generated({ female: undefined })],
    ["a male line that ends with kâ", generated({ male: femaleStatement })],
    ["a line without its particle", generated({ male: { ...vendorReply.male, particle: "kráp" } })],
    ["words that drift from the Thai", generated({ male: { ...maleLine, thai: "จอดหน้าตลาดครับ" } })],
    ["Latin letters in the Thai", generated({ male: withWord("QR", "kiu", "mid") })],
    ["Thai digits in the Thai", generated({ male: withWord("5", "hâa", "falling") })],
    ["a bare คุณ", generated({ male: withWord("คุณ", "kun", "mid") })],
    ["an RTGS spelling", generated({ male: withWord("เผ็ด", "phèt", "low") })],
    ["a tone that contradicts its mark", generated({ male: withWord("เผ็ด", "pèt", "high") })],
    ["a male-only particle inside the female line", generated({ female: withKrápInside() })],
    [
      "a particle spelled as another syllable",
      generated({
        male: {
          ...maleLine,
          thai: "จอดตลาดครับครับ",
          words: [
            ...maleLine.words.slice(0, -1),
            word("ครับ", "káp", "high"),
            ...maleLine.words.slice(-1),
          ],
        },
      }),
    ],
    [
      "a word spelled differently from the golden corpus",
      generated({ male: withWord("ห้อง", "hɔ̂ɔng", "falling") }),
    ],
    ["Thai script in the tip", generated({ tip: "Say ครับ last." })],
    ["one Reply Variant", generated({ replyVariants: [vendorReply] })],
    [
      "a Reply Variant with a wrong tone",
      generated({
        replyVariants: [
          vendorReply,
          {
            ...vendorReply,
            male: { thai: "มา", particle: null, words: [word("มา", "maa", "rising")] },
          },
        ],
      }),
    ],
    [
      "a Reply Variant question that ends with kâ",
      generated({ replyVariants: [vendorReply, { ...questionReply, female: femaleStatement }] }),
    ],
    [
      "a Reply Variant with an undeclared particle",
      generated({
        replyVariants: [vendorReply, { ...questionReply, male: { ...maleLine, particle: null } }],
      }),
    ],
    ["allergy copy", generated({ male: withWord("แพ้กุ้ง", "pɛ́ɛ", "high") })],
  ])("rejects %s", (_name, text) => {
    const check = checkPhrase(statementBrief, text);
    expect(check.ok).toBe(false);
    expect(check).not.toHaveProperty("item");
  });
});

describe("checkPrice", () => {
  test("turns a sound generation into a generated price in both voices", () => {
    expect(checkPrice(fortyBaht, generatedPrice())).toMatchObject({
      ok: true,
      item: {
        id: "baht-40",
        amount: 40,
        status: "generated",
        lines: { female: { particle: "kâ" } },
      },
    });
  });

  test("rejects a line that says another amount", () => {
    const check = checkPrice({ ...fortyBaht, amount: 14 }, generatedPrice());
    expect(check).toMatchObject({ ok: false, problems: [/male/, /female/].map(stringMatching) });
  });

  test("rejects a second number after the right one", () => {
    const text = generatedPrice(word("สี่สิบห้า", "sìi", "low"));
    expect(checkPrice(fortyBaht, text).ok).toBe(false);
  });
});

test("rejects a price line with another number after baht", () => {
  const { male, female } = JSON.parse(generatedPrice());
  const [forty, baht, kráp] = male.words;
  const words = [forty, baht, word("ห้า", "hâa", "falling"), kráp];
  const text = JSON.stringify({ male: { ...male, thai: "สี่สิบบาทห้าครับ", words }, female });
  expect(checkPrice(fortyBaht, text)).toMatchObject({
    ok: false,
    problems: [stringMatching(/^male/)],
  });
});

describe("numberReadings", () => {
  test.each([
    [14, "full", ["สิบสี่"]],
    [20, "full", ["ยี่สิบ"]],
    [21, "full", ["ยี่สิบเอ็ด"]],
    [40, "full", ["สี่สิบ"]],
    [105, "full", ["หนึ่งร้อยห้า"]],
    [150, "full", ["หนึ่งร้อยห้าสิบ", "ร้อยห้าสิบ"]],
    [1500, "full", ["หนึ่งพันห้าร้อย"]],
    [100, "short", ["ร้อยหนึ่ง", "ร้อยนึง"]],
    [120, "short", ["ร้อยยี่"]],
    [250, "short", ["สองร้อยห้า"]],
    [1200, "short", ["พันสอง"]],
    [1500, "short", ["พันห้า"]],
  ] as const)("reads %i (%s) as chapter 07 does", (amount, reading, expected) => {
    expect(numberReadings(amount, reading)).toEqual(expected);
  });
});

describe("checkDish", () => {
  test("names the dish after its brief and keeps one sentence per voice", () => {
    expect(checkDish(marketDish, generatedDish())).toMatchObject({
      ok: true,
      item: { slug: "joke", name: "Joke", sentences: { male: { particle: "kráp" } } },
    });
  });

  test("rejects spaces between the words of an order", () => {
    const check = checkDish(
      marketDish,
      generatedDish({ male: { ...maleLine, thai: "จอดตลาด ครับ" } }),
    );
    expect(check).toEqual({
      ok: false,
      problems: ["male: write the line without spaces between words."],
    });
  });

  test("rejects a dish order that ends like a question", () => {
    expect(checkDish(marketDish, generatedDish({ female: femaleQuestion })).ok).toBe(false);
  });
});

function stringMatching(pattern: RegExp) {
  return expect.stringMatching(pattern);
}

function word(thai: string, soundSpelling: string, tone: string) {
  return { thai, syllables: [{ soundSpelling, tone }] };
}

function withWord(thai: string, soundSpelling: string, tone: string) {
  return {
    ...maleLine,
    thai: `${thai}${maleLine.thai}`,
    words: [word(thai, soundSpelling, tone), ...maleLine.words],
  };
}

function withKrápInside() {
  return {
    ...femaleStatement,
    thai: `ครับ${femaleStatement.thai}`,
    words: [word("ครับ", "kráp", "high"), ...femaleStatement.words],
  };
}
