import type { Voice } from "@streetthai/content";
import { describe, expect, test } from "vitest";
import { checkDish, checkPhrase, checkPrice, checkWord, numberReadings } from "../index.ts";
import {
  explain,
  fortyBaht,
  generated,
  generatedDish,
  generatedPrice,
  generatedWord,
  learnerLine,
  marketDish,
  marketWord,
  politeLine,
  questionBrief,
  questionReply,
  softenedLine,
  statementBrief,
  vendorReply,
} from "./builders.ts";

describe("checkPhrase", () => {
  test("turns one line into a Phrase Card with both voices and joined syllables", () => {
    expect(checkPhrase(statementBrief, generated())).toMatchObject({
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
          { meaning: "By the market.", lines: { male: { thai: "จอดตลาด" } } },
          { lines: { male: { particle: "kráp" }, female: { particle: "ká" } } },
        ],
      },
    });
  });

  test.each([
    ["a statement", statementBrief, learnerLine, "จอดตลาดค่ะ", "kâ", "falling"],
    ["a question", questionBrief, learnerLine, "จอดตลาดคะ", "ká", "high"],
    ["a statement softened with ná", statementBrief, softenedLine, "จอดตลาดนะคะ", "ká", "high"],
  ] as const)(
    "ends %s for a woman as chapter 06 does",
    (_name, brief, line, thai, particle, tone) => {
      const check = checkPhrase(brief, generated({ line }));
      const female = check.ok ? check.item.lines.female : undefined;
      expect(female).toMatchObject({ thai, particle });
      expect(female?.syllables.at(-1)).toEqual({ soundSpelling: particle, tone, joinsNext: false });
    },
  );

  test("gives a reply without a polite ending no particle in either voice", () => {
    const check = checkPhrase(statementBrief, generated());
    const lines = check.ok ? check.item.replyVariants[0]?.lines : undefined;
    expect([lines?.male.particle, lines?.female.particle]).toEqual([undefined, undefined]);
  });

  test("takes a separate female line only where the pronoun differs", () => {
    const check = checkPhrase(
      statementBrief,
      generated({ line: withWord("ผม=pǒm:r"), female: withWord("ฉัน=chán:h") }),
    );
    expect(check).toMatchObject({
      ok: true,
      item: { lines: { male: { thai: "ผมจอดตลาดครับ" }, female: { thai: "ฉันจอดตลาดค่ะ" } } },
    });
  });

  test.each([
    ["ไหม=mái:h", "จอดตลาดไหมคะ"],
    ["เหรอ=rə̌ə:r", "จอดตลาดเหรอคะ"],
  ])("ends a reply asked with %s high even when the model calls it a statement", (word, thai) => {
    const reply = { ...vendorReply, line: politeLine.replace("*", `${word} *`) };
    const check = checkPhrase(statementBrief, generated({ replies: [reply, questionReply] }));
    const female = check.ok ? check.item.replyVariants[0]?.lines.female : undefined;
    expect(female).toMatchObject({ thai, particle: "ká" });
  });

  test.each([
    ["ไหม=mái:h", "ไม่รู้ว่าเผ็ดไหมค่ะ"],
    ["เหรอ=rə̌ə:r", "ไม่รู้ว่าเผ็ดเหรอค่ะ"],
  ])("ends a statement that only reports a question with %s falling", (word, thai) => {
    const line = `ไม่=mâi:f รู้=rúu:h ว่า=wâa:f เผ็ด=pèt:l ${word} *`;
    const reply = { ...vendorReply, line };
    const text = generated({
      line: explain(line),
      replies: [reply, { ...reply, question: true }],
    });
    const spoken = { thai, particle: "kâ" };
    const asked = { thai: thai.replace("ค่ะ", "คะ"), particle: "ká" };
    expect(checkPhrase(statementBrief, text)).toMatchObject({
      ok: true,
      item: {
        lines: { male: { particle: "kráp" }, female: spoken },
        replyVariants: [{ lines: { female: spoken } }, { lines: { female: asked } }],
      },
    });
    expect(checkPhrase(questionBrief, text)).toMatchObject({
      ok: true,
      item: { lines: { female: asked } },
    });
  });

  test.each([
    ["a softener after ว่า", "ว่า=wâa:f เผ็ด=pèt:l นะ=ná:h *"],
    ["ว่า only inside another word", "ถูก=tùuk:l กว่า=gwàa:l ไหม=mái:h *"],
  ])("still ends a statement high with %s", (_name, line) => {
    expect(checkPhrase(statementBrief, generated({ line: explain(line) }))).toMatchObject({
      ok: true,
      item: { lines: { female: { particle: "ká" } } },
    });
  });

  test("allows words that only look like a glued ending or a known word", () => {
    const line = withWord("ชนะ=chá:h-ná:h ผ้าไหม=pâa:f-mǎi:r ไหม้=mâi:f โยคะ=yoo:m-ká:h");
    expect(checkPhrase(statementBrief, generated({ line }))).toMatchObject({ ok: true });
  });

  test("allows a thank-you, which only contains the banned bare pronoun", () => {
    const line = withWord("ขอบคุณ=kɔ̀ɔp:l-kun:m");
    expect(checkPhrase(statementBrief, generated({ line })).ok).toBe(true);
  });

  test("keeps the space Thai itself needs and hides the ones between words", () => {
    const line = explain("ช้า=cháa:h ๆ=cháa:h _ หน่อย=nɔ̀i:l *");
    expect(checkPhrase(statementBrief, generated({ line }))).toMatchObject({
      ok: true,
      item: { lines: { male: { thai: "ช้าๆ หน่อยครับ" } } },
    });
  });

  test("keeps one Word Meaning per word on both lines, none for the particle", () => {
    expect(checkPhrase(statementBrief, generated())).toMatchObject({
      ok: true,
      item: {
        lines: {
          male: { wordMeanings: ["stop", "the market"] },
          female: { wordMeanings: ["stop", "the market"] },
        },
      },
    });
  });

  test("reads a Word Meaning of two words with its question mark", () => {
    const check = checkPhrase(
      questionBrief,
      generated({ line: "ได้=dâai:f=can ไหม=mái:h=yes_or_no? *" }),
    );
    expect(check).toMatchObject({
      ok: true,
      item: {
        lines: {
          male: { wordMeanings: ["can", "yes or no?"] },
          female: { wordMeanings: ["can", "yes or no?"] },
        },
      },
    });
  });

  test.each([
    [0, []],
    [1, [vendorReply]],
    [2, [vendorReply, questionReply]],
  ] as const)("takes exactly the %i replies its brief asks for", (replies, written) => {
    const brief = { ...statementBrief, replies };
    expect(checkPhrase(brief, generated({ replies: written }))).toMatchObject({ ok: true });
    for (const other of [[], [vendorReply], [vendorReply, questionReply]]) {
      if (other.length === replies) continue;
      expect(checkPhrase(brief, generated({ replies: other }))).toEqual({
        ok: false,
        problems: [`replies: write exactly ${replies}, not ${other.length}.`],
      });
    }
  });

  test("a reaction carries the Cue of its brief and no replies", () => {
    const cue = "A friend shows you their new puppy";
    const check = checkPhrase({ ...statementBrief, replies: 0, cue }, generated({ replies: [] }));
    expect(check).toMatchObject({ ok: true, item: { cue, replyVariants: [] } });
  });

  test("names a word without its meaning", () => {
    const check = checkPhrase(statementBrief, generated({ line: politeLine }));
    expect(check).toEqual({
      ok: false,
      problems: [
        'line: give the meaning of "จอด", as in thai=sound:tone=meaning.',
        'line: give the meaning of "ตลาด", as in thai=sound:tone=meaning.',
      ],
    });
  });

  test("spells a word as the table does, also when a shorter known word in it is said longer alone", () => {
    expect(checkHear("dâi:f-yin:m").ok).toBe(true);
    expect(checkHear("dâai:f-yin:m")).toEqual({
      ok: false,
      problems: ['line: "ได้ยิน" is spelled dâi-yin, not dâai-yin.'],
    });
  });

  test("lets a line hand a question back with คุณ, directly before ล่ะ", () => {
    const line = "คุณ=kun:m=you ล่ะ=lâ:f=what_about *";
    expect(checkPhrase(questionBrief, generated({ line }))).toMatchObject({
      ok: true,
      item: { lines: { male: { thai: "คุณล่ะครับ" }, female: { thai: "คุณล่ะคะ" } } },
    });
  });

  test.each([
    ["not JSON", "Here is your phrase"],
    ["a missing line", generated({ line: undefined })],
    ["a line without its polite ending", generated({ line: explain(vendorReply.line) })],
    ["a word without its sound", generated({ line: withWord("หน้า") })],
    ["an unknown tone letter", generated({ line: withWord("หน้า=nâa:x") })],
    ["Sound Spelling where the Thai belongs", generated({ line: withWord("nâa=nâa:f") })],
    ["Latin letters in the Thai", generated({ line: withWord("QR=kiu:m") })],
    ["digits in the Thai", generated({ line: withWord("5=hâa:f") })],
    ["a bare คุณ", generated({ line: withWord("คุณ=kun:m") })],
    [
      "a bare คุณ in a line that also hands the question back",
      generated({ line: "คุณ=kun:m=you จอด=jɔ̀ɔt:l=stop คุณ=kun:m=you ล่ะ=lâ:f=what_about *" }),
    ],
    ["an RTGS spelling", generated({ line: withWord("เผ็ด=phèt:l") })],
    ["a tone that contradicts its mark", generated({ line: withWord("เผ็ด=pèt:h") })],
    [
      "a word spelled differently from the golden corpus",
      generated({ line: withWord("ห้อง=hɔ̂ɔng:f") }),
    ],
    ["เท่าไหร่ with a falling end", generated({ line: withWord("เท่าไหร่=tâo:f-râi:f") })],
    [
      "a known word spelled wrong at the end of a longer one",
      generated({ line: withWord("เผ็ดน้อย=pèt:l-nɔ̀i:l") }),
    ],
    [
      "a known word spelled wrong at the start of a longer one",
      generated({ line: withWord("ห้องน้ำ=hɔ̂ɔng:f-náam:h") }),
    ],
    ["a particle glued to a word", generated({ line: withWord("ไหมครับ=mái:h-kráp:h") })],
    ["a softener glued to a word", generated({ line: withWord("รอนะ=rɔɔ:m-ná:h") })],
    ["a male pronoun both voices would say", generated({ line: withWord("ผม=pǒm:r") })],
    ["a male pronoun in the female line", generated({ female: withWord("ผม=pǒm:r") })],
    [
      "a gendered pronoun in a reply",
      generated({ replies: [{ ...vendorReply, line: "ฉัน=chán:h *" }, questionReply] }),
    ],
    ["a written-out particle", generated({ line: withWord("ครับ=kráp:h") })],
    ["a polite mark inside the line", generated({ line: `* ${learnerLine}` })],
    ["an unsound female line", generated({ female: withWord("เผ็ด=phèt:l") })],
    ["allergy copy", generated({ line: withWord("แพ้กุ้ง=pɛ́ɛ:h-gûng:f") })],
    ["Thai script in the tip", generated({ tip: "Say ครับ last." })],
    [
      "Thai that does not divide into its Sound Spelling, before any audio is bought",
      generated({ line: withWord("หน้า=nâa:f-nâa:f") }),
    ],
    ["a line too long for the stage", generated({ line: explain(`${"จอด=jɔ̀ɔt:l ".repeat(24)}*`) })],
    [
      "a word wider than a phone row",
      generated({ line: withWord(`${"จอด".repeat(9)}=${Array(9).fill("jɔ̀ɔt:l").join("-")}`) }),
    ],
    [
      "a reply that does not divide",
      generated({ replies: [{ ...vendorReply, line: "หน้า=nâa:f-nâa:f" }, questionReply] }),
    ],
    ["one reply where the brief asks for two", generated({ replies: [vendorReply] })],
    ["Thai script in a Word Meaning", generated({ line: learnerLine.replace("=stop", "=จอด") })],
    [
      "a reply with a wrong tone",
      generated({ replies: [vendorReply, { ...questionReply, line: "มา=maa:r *" }] }),
    ],
  ])("rejects %s", (_name, text) => {
    const check = checkPhrase(statementBrief, text);
    expect(check.ok).toBe(false);
    expect(check).not.toHaveProperty("item");
  });
});

describe("checkWord", () => {
  test("turns a single word into a card in both voices, without a particle", () => {
    expect(checkWord(marketWord, generatedWord())).toMatchObject({
      ok: true,
      item: {
        id: "market",
        meaning: "The market",
        lines: { male: { thai: "ตลาด" }, female: { thai: "ตลาด" } },
      },
    });
  });

  test("ends a Build-up step politely for each voice when the writer asks for it", () => {
    const check = checkWord(marketWord, generatedWord({ line: learnerLine }));
    expect(check).toMatchObject({
      ok: true,
      item: { lines: { male: { particle: "kráp" }, female: { particle: "kâ" } } },
    });
  });

  test("allows the word for hair, which is a pronoun only when it means I", () => {
    const hair = checkWord(marketWord, generatedWord({ line: "ผม=pǒm:r=hair" }));
    expect(hair.ok).toBe(true);
  });

  test.each([
    ["a word without its meaning", { line: "ตลาด=dtà:l-làat:l" }],
    ["Thai that does not divide", { line: "ตลาด=dtà:l=market" }],
    ["a pronoun only one voice uses", { line: "ผม=pǒm:r=I" }],
    ["Thai script in the meaning", { meaning: "ตลาด" }],
  ])("rejects %s", (_name, overrides) => {
    expect(checkWord(marketWord, generatedWord(overrides)).ok).toBe(false);
  });
});

describe("a line that one person of a talk says", () => {
  const friend = "เพื่อน=pʉ̂an:f=friend ผม=pǒm:r=my *";

  test("has only the voice of that person, with the polite word of that voice", () => {
    expect(linesSaidBy("male")).toEqual({ male: expect.objectContaining({ thai: "จอดตลาดครับ" }) });
    expect(linesSaidBy("female")).toEqual({
      female: expect.objectContaining({ thai: "จอดตลาดค่ะ" }),
    });
  });

  test("may hold the word for I of that voice and no other", () => {
    const hers = "เพื่อน=pʉ̂an:f=friend ฉัน=chán:h=my *";
    expect(problemsOf("male", friend)).toEqual([]);
    expect(problemsOf("female", hers)).toEqual([]);
    expect(problemsOf("female", friend)).toEqual(['line: a woman does not say "ผม".']);
    expect(problemsOf("male", hers)).toEqual(['line: a man does not say "ฉัน".']);
    expect(problemsOf(undefined, friend)).toEqual(['line: "ผม" fits one voice only.']);
  });

  test("has no second line for the other voice", () => {
    const answer = generatedWord({ line: learnerLine, female: learnerLine });
    expect(checkWord({ ...marketWord, voice: "male" }, answer)).toEqual({
      ok: false,
      problems: ['female: only a man says this line, so leave "female" out.'],
    });
  });
});

describe("checkPrice", () => {
  test("turns one line into a price in both voices", () => {
    expect(checkPrice(fortyBaht, generatedPrice())).toMatchObject({
      ok: true,
      item: {
        id: "baht-40",
        amount: 40,
        status: "generated",
        lines: { male: { thai: "สี่สิบบาทครับ" }, female: { thai: "สี่สิบบาทค่ะ" } },
      },
    });
  });

  test("rejects a price with a word nobody explains", () => {
    const check = checkPrice(fortyBaht, generatedPrice("สี่สิบ=sìi:l-sìp:l"));
    expect(check).toEqual({
      ok: false,
      problems: [expect.stringContaining('give the meaning of "สี่สิบ"')],
    });
  });

  test("rejects a line that says another amount", () => {
    expect(checkPrice({ ...fortyBaht, amount: 14 }, generatedPrice()).ok).toBe(false);
  });

  test("rejects a second number, straight after the right one or after baht", () => {
    expect(checkPrice(fortyBaht, generatedPrice("สี่สิบห้า=sìi:l-sìp:l-hâa:f=forty-five")).ok).toBe(
      false,
    );
    const text = generatedPrice().replace("*", "ห้า=hâa:f=five *");
    expect(checkPrice(fortyBaht, text)).toMatchObject({
      ok: false,
      problems: [expect.any(String)],
    });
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
    [250, "full", ["สองร้อยห้าสิบ"]],
    [1500, "full", ["หนึ่งพันห้าร้อย"]],
    [100, "short", ["ร้อยหนึ่ง", "ร้อยนึง"]],
    [120, "short", ["ร้อยยี่"]],
    [1200, "short", ["พันสอง"]],
    [1500, "short", ["พันห้า"]],
    [50, "short", ["ห้าสิบ"]],
    [105, "short", ["หนึ่งร้อยห้า"]],
    [250, "short", ["สองร้อยห้าสิบ"]],
    [3000, "short", ["สามพัน"]],
  ] as const)("reads %i (%s) as chapter 07 does", (amount, reading, expected) => {
    expect(numberReadings(amount, reading)).toEqual(expected);
  });
});

test("no two prices up to 9,999 baht share a full reading", () => {
  const seen = new Map<string, number>();
  const clashes: string[] = [];
  for (let amount = 1; amount <= 9999; amount += 1) {
    for (const reading of numberReadings(amount, "full")) {
      const other = seen.get(reading);
      if (other !== undefined) clashes.push(`${other} and ${amount}`);
      seen.set(reading, amount);
    }
  }
  expect(clashes).toEqual([]);
  expect(seen.size).toBe(9999 + 90);
});

describe("checkDish", () => {
  test("names the dish after its brief and orders it in both voices", () => {
    expect(checkDish(marketDish, generatedDish())).toMatchObject({
      ok: true,
      item: {
        slug: "joke",
        name: "Joke",
        sentences: { male: { particle: "kráp" }, female: { particle: "kâ" } },
      },
    });
  });

  test("rejects an order that does not divide into its Sound Spelling", () => {
    const check = checkDish(marketDish, generatedDish({ line: "หน้า=nâa:f-nâa:f *" }));
    expect(check).toMatchObject({ ok: false, problems: [expect.any(String), expect.any(String)] });
  });

  test("rejects spaces between the words of an order", () => {
    const check = checkDish(marketDish, generatedDish({ line: politeLine.replace(" *", " _ *") }));
    expect(check).toEqual({ ok: false, problems: ["line: write the line without _."] });
  });
});

function checkHear(sound: string) {
  return checkPhrase(statementBrief, generated({ line: withWord(`ได้ยิน=${sound}=hear`) }));
}

function linesSaidBy(voice: Voice) {
  const check = checkWord({ ...marketWord, voice }, generatedWord({ line: learnerLine }));
  return check.ok ? check.item.lines : check.problems;
}

function problemsOf(voice: Voice | undefined, line: string): readonly string[] {
  const brief = { ...marketWord, ...(voice && { voice }) };
  const check = checkWord(brief, generatedWord({ line }));
  return check.ok ? [] : check.problems;
}

function withWord(word: string): string {
  return explain(`${word} ${politeLine}`);
}
