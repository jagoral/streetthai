import { describe, expect, test } from "vitest";
import { checkPhrase, type PhraseBrief } from "../index.ts";
import {
  femaleQuestion,
  femaleSoftened,
  femaleSoftenedWrong,
  femaleStatement,
  generated,
  maleLine,
  questionBrief,
  statementBrief,
  vendorReply,
} from "./builders.ts";

describe("checkPhrase", () => {
  test("turns a sound generation into a generated Phrase Card with joined syllables", () => {
    const check = checkPhrase(statementBrief, generated());
    expect(check).toMatchObject({
      ok: true,
      card: {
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
      },
    });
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
    ["a line without its particle", generated({ male: { ...vendorReply, particle: "kráp" } })],
    ["words that drift from the Thai", generated({ male: { ...maleLine, thai: "จอดหน้าตลาดครับ" } })],
    ["Latin letters in the Thai", generated({ male: withWord("QR", "kiu", "mid") })],
    ["Thai digits in the Thai", generated({ male: withWord("5", "hâa", "falling") })],
    ["a bare คุณ", generated({ male: withWord("คุณ", "kun", "mid") })],
    ["an RTGS spelling", generated({ male: withWord("เผ็ด", "phèt", "low") })],
    ["a tone that contradicts its mark", generated({ male: withWord("เผ็ด", "pèt", "high") })],
    ["a male-only particle inside the female line", generated({ female: withKrápInside() })],
    ["Thai script in the tip", generated({ tip: "Say ครับ last." })],
    ["one Reply Variant", generated({ replyVariants: [vendorReply] })],
    [
      "a Reply Variant with a wrong tone",
      generated({
        replyVariants: [
          vendorReply,
          { ...vendorReply, thai: "มา", words: [word("มา", "maa", "rising")] },
        ],
      }),
    ],
  ])("rejects %s", (_name, text) => {
    const check = checkPhrase(statementBrief, text);
    expect(check.ok).toBe(false);
    expect(check).not.toHaveProperty("card");
  });
});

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
