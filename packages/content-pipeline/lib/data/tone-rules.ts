import type { Tone } from "@streetthai/ui";

export type ConsonantClass = "low" | "mid" | "high";

/** The class of each living consonant, which every tone starts from. */
export const consonantClasses: Readonly<Record<ConsonantClass, string>> = {
  mid: "กจฎฏดตบปอ",
  high: "ขฉฐถผฝศษสห",
  low: "คฆงชซฌญฑฒณทธนพฟภมยรลวฬฮ",
};

/** Consonants that take the class of a single consonant said before them, as in ตลาด. */
export const followingConsonants = "งญนมยรลว";

/** A syllable written with one consonant and no vowel, such as the first of ตลาด. */
export const aConsonant = /^[ก-ฮ]$/u;

/** The vowels written before the consonant they follow in speech. */
export const leadingVowel = /^[เแโใไ]/u;

export const toneMarks = { ek: "่", tho: "้", tri: "๊", chattawa: "๋" } as const;

/** The tone of a syllable with mai ek or mai tho. Mai tri is always high, mai chattawa rising. */
export const markedTones: Readonly<Record<"ek" | "tho", Readonly<Record<ConsonantClass, Tone>>>> = {
  ek: { low: "falling", mid: "low", high: "low" },
  tho: { low: "high", mid: "falling", high: "falling" },
};

/** The tone of an unmarked syllable that does not end in a stop. */
export const openTones: Readonly<Record<ConsonantClass, Tone>> = {
  low: "mid",
  mid: "mid",
  high: "rising",
};

export interface ToneException {
  /** The Thai of one Sound Spelling word. */
  readonly word: string;
  readonly tones: readonly Tone[];
}

/**
 * Words said with another tone than their letters give. Only what chapter 06, chapter 07 or the golden
 * corpus fixes stands here. Every other exception comes from a recorded native verdict (ADR-0009).
 */
export const fixedToneExceptions: readonly ToneException[] = [
  { word: "ไหม", tones: ["high"] },
  { word: "ก็", tones: ["falling"] },
];
