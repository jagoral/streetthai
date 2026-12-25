import type { Syllable } from "@streetthai/content";
import { tones, type Tone } from "@streetthai/ui";
import { expect, test } from "vitest";
import { fixedToneExceptions, toneMismatches } from "../index.ts";

test.each([
  ["a mid consonant", "ไป", "bpai", "mid"],
  ["a low consonant", "มา", "maa", "mid"],
  ["a high consonant", "ขอ", "kɔ̌ɔ", "rising"],
  ["a leading ห", "หมู", "mǔu", "rising"],
  ["a leading อ before ย", "อยู่", "yùu", "low"],
  ["mai ek on a low consonant", "ไม่", "mâi", "falling"],
  ["mai ek on a mid consonant", "ไก่", "gài", "low"],
  ["mai tho on a low consonant", "น้ำ", "náam", "high"],
  ["mai tho on a high consonant", "ข้าว", "kâao", "falling"],
  ["mai tri", "แป๊บ", "bpɛ́p", "high"],
  ["mai chattawa", "เดี๋ยว", "dǐao", "rising"],
  ["a short stopped low syllable", "รับ", "ráp", "high"],
  ["a long stopped low syllable", "มาก", "mâak", "falling"],
  ["a stopped mid syllable", "บาท", "bàat", "low"],
  ["a stopped high syllable", "เผ็ด", "pèt", "low"],
  ["a short open syllable", "นะ", "ná", "high"],
] as const)("derives the tone of %s", (_rule, thai, spelled, tone) => {
  expect(mismatches(thai, spelled, [tone])).toEqual([]);
  const others = tones.filter((other) => other !== tone);
  for (const other of others) {
    expect(mismatches(thai, spelled, [other])).toEqual([
      { word: thai, syllable: thai, written: other, derived: tone },
    ]);
  }
});

test.each([
  ["ตลาด", "dtà-làat", ["low", "low"]],
  ["ขนม", "kà-nǒm", ["low", "rising"]],
  ["อร่อย", "à-rɔ̀i", ["low", "low"]],
  ["เสมอ", "sà-mə̌ə", ["low", "rising"]],
  ["แกงมัสมั่น", "gɛɛng mát-sà-màn", ["mid", "high", "low", "low"]],
] as const)("%s takes the class of the single consonant before it", (thai, spelled, said) => {
  expect(mismatches(thai, spelled, said)).toEqual([]);
});

test("a consonant in the word before, or one said with its own long vowel, does not lend its class", () => {
  expect(mismatches("จะมา", "jà maa", ["low", "mid"])).toEqual([]);
  expect(mismatches("จะมา", "jà-maa", ["low", "mid"])).toEqual([]);
  expect(mismatches("บริการ", "bɔɔ-rí-gaan", ["mid", "high", "mid"])).toEqual([]);
  expect(mismatches("สบาย", "sà-baai", ["low", "mid"])).toEqual([]);
});

test("a repeat has the tone of the syllable it repeats", () => {
  expect(mismatches("ช้าๆ", "cháa cháa", ["high", "high"])).toEqual([]);
  expect(mismatches("ช้าๆ", "cháa cháa", ["high", "mid"])).toEqual([
    { word: "ๆ", syllable: "ๆ", written: "mid", derived: "high" },
  ]);
});

test("a repeat keeps a tone whose class was lent", () => {
  const said = ["low", "low", "low"] as const;
  expect(mismatches("ตลาดๆ", "dtà-làat làat", said)).toEqual([]);
});

test("the only fixed exceptions are ไหม said high and ก็ said falling, each as its own word", () => {
  expect(fixedToneExceptions).toEqual([
    { word: "ไหม", tones: ["high"] },
    { word: "ก็", tones: ["falling"] },
  ]);
  expect(mismatches("ก็ได้", "gɔ̂ɔ dâai", ["falling", "falling"])).toEqual([]);
  expect(mismatches("ก็", "gɔ̂ɔ", ["falling"], [])).toHaveLength(1);
  expect(mismatches("ไหม", "mái", ["high"])).toEqual([]);
  expect(mismatches("ก็", "gɔɔ", ["mid"])).toHaveLength(1);
  expect(mismatches("ไหม", "mǎi", ["rising"])).toHaveLength(1);
  expect(mismatches("ผ้าไหม", "pâa-mái", ["falling", "high"])).toHaveLength(1);
  expect(mismatches("ไหม", "mái", ["high"], [])).toHaveLength(1);
});

test("an exception covers its word in its tones only", () => {
  const meter = [{ word: "มิเตอร์", tones: ["high", "falling"] as const }];
  expect(mismatches("มิเตอร์", "mí-dtə̂ə", ["high", "falling"])).toHaveLength(1);
  expect(mismatches("มิเตอร์", "mí-dtə̂ə", ["high", "falling"], meter)).toEqual([]);
  expect(mismatches("มิเตอร์", "mí-dtə̀ə", ["high", "low"], meter)).toHaveLength(1);
});

function mismatches(
  thai: string,
  spelled: string,
  said: readonly Tone[],
  exceptions = fixedToneExceptions,
) {
  const parts = spelled
    .split(" ")
    .flatMap((word) =>
      word.split("-").map((part, index, all) => ({ part, joinsNext: index < all.length - 1 })),
    );
  const syllables: readonly Syllable[] = parts.map(({ part, joinsNext }, index) => ({
    soundSpelling: part,
    tone: said[index] ?? "mid",
    joinsNext,
  }));
  return toneMismatches({ thai, syllables }, exceptions);
}
