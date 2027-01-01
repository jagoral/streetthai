import {
  aLeadingVowel,
  clusterLetters,
  finalLetters,
  irregularSyllables,
  onsetLetters,
  repeatMark,
  silentLetters,
  silentLetterBeforeFinal,
  toneMark,
  vowelPatterns,
} from "./data/thai-spelling.ts";
import type { Syllable } from "./schema.ts";

/** The characters of a Thai text that write one syllable, `to` not included. */
export interface ThaiSpan {
  readonly from: number;
  readonly to: number;
}

/** Thrown when a line's Thai cannot be divided into its Sound Spelling syllables in one way only. */
export class SyllableSplitError extends Error {
  constructor(thai: string, spelled: string, ways: number) {
    super(
      `"${thai}" can be divided into "${spelled}" in ${ways} ways, not 1. Extend lib/data/thai-spelling.ts.`,
    );
    this.name = "SyllableSplitError";
  }
}

/**
 * Finds the characters that write each syllable of a line. Thai marks no syllable breaks, so each
 * syllable's Sound Spelling decides which letters can write it, and only one division may fit the
 * whole line. Two neighbours overlap by one letter when it both closes the first and opens the next.
 * A vowel written before a consonant that is a syllable of its own, as in `เสมอ`, lies in the span of
 * that consonant, although it is said in the next one.
 */
export function thaiSyllables(thai: string, syllables: readonly Syllable[]): readonly ThaiSpan[] {
  const spellings = syllables.map(({ soundSpelling }) => soundSpelling);
  const written = spellings.map(writtenAs);

  function divide(index: number, after: number, vowel = ""): readonly (readonly ThaiSpan[])[] {
    const from = vowel === "" ? skipSpaces(thai, after) : after;
    const pattern = written[index];
    if (pattern === undefined) return from === thai.length && vowel === "" ? [[]] : [];
    const spans = vowel === "" ? spansFrom(index, from, pattern) : spansAfter(vowel, from, pattern);
    const whole = spans.flatMap((span) =>
      divide(index + 1, span.to).map((rest) => [span, ...rest]),
    );
    const leading = thai.charAt(from);
    const isInside =
      vowel === "" &&
      aLeadingVowel.test(leading) &&
      isShortOpenA(spellings[index]) &&
      pattern.test(thai.charAt(from + 1));
    if (!isInside) return whole;
    const span = { from, to: from + 2 };
    return [...whole, ...divide(index + 1, span.to, leading).map((rest) => [span, ...rest])];
  }

  /** The spans that write a syllable whose vowel stands before the consonant at `from`. */
  function spansAfter(vowel: string, from: number, pattern: RegExp): readonly ThaiSpan[] {
    return spansOf(from).filter(({ to }) => pattern.test(`${vowel}${thai.slice(from, to)}`));
  }

  function spansOf(from: number): ThaiSpan[] {
    return Array.from({ length: longestSyllable }, (_, extra) => ({
      from,
      to: from + extra + 1,
    })).filter(({ to }) => to <= thai.length);
  }

  function spansFrom(index: number, from: number, pattern: RegExp): readonly ThaiSpan[] {
    const spans = spansOf(from).filter(({ to }) => pattern.test(thai.slice(from, to)));
    if (thai[from] === repeatMark && spellings[index] === spellings[index - 1]) {
      spans.push({ from, to: from + 1 });
    }
    if (
      isClosed(spellings[index - 1]) &&
      isLinker(spellings[index]) &&
      pattern.test(thai.slice(from - 1, from))
    ) {
      spans.push({ from: from - 1, to: from });
    }
    return spans;
  }

  const ways = divide(0, 0);
  const [only] = ways;
  if (only === undefined || ways.length > 1) {
    throw new SyllableSplitError(thai, spellings.join(" "), ways.length);
  }
  return only;
}

const longestSyllable = 10;

function skipSpaces(thai: string, from: number): number {
  let next = from;
  while (thai[next] === " ") next += 1;
  return next;
}

function isClosed(spelling: string | undefined): boolean {
  return spelling !== undefined && /[ptkmng]$/u.test(spelling);
}

/** A syllable such as `sà` that can be said on a letter the syllable before it ends with. */
function isLinker(spelling: string | undefined): boolean {
  return isShortOpenA(spelling) && !withoutMarks(spelling ?? "").startsWith("a");
}

/** A syllable such as `sà` or `à`, which one consonant without a vowel can write. */
function isShortOpenA(spelling: string | undefined): boolean {
  return spelling !== undefined && /^[^aeiouɔəɛʉ]*a$/u.test(withoutMarks(spelling));
}

const patterns = new Map<string, RegExp>();

function writtenAs(spelling: string): RegExp {
  const known = patterns.get(spelling);
  if (known !== undefined) return known;
  const pattern = patternFor(spelling);
  patterns.set(spelling, pattern);
  return pattern;
}

/** A pattern for every way Thai can write one Sound Spelling syllable. Tone marks are not compared. */
function patternFor(spelling: string): RegExp {
  const letters = withoutMarks(spelling);
  const [, onset = "", rhyme = ""] = /^([^aeiouɔəɛʉ]*)(.*)$/u.exec(letters) ?? [];
  const ways = Object.entries(finalLetters).flatMap(([final, closing]) => {
    if (!rhyme.endsWith(final)) return [];
    const vowels = vowelPatterns[rhyme.slice(0, rhyme.length - final.length)] ?? [];
    return vowels
      .filter((pattern) => pattern.includes("F") === (final !== ""))
      .map((pattern) =>
        pattern
          .replace("O", `(?:${onsetsOf(onset).join("|")})`)
          .replace("T", toneMark)
          .replace("F", `${silentLetterBeforeFinal}(?:${closing.join("|")})`),
      );
  });
  ways.push(...(irregularSyllables[letters] ?? []));
  return new RegExp(ways.length === 0 ? "^(?!)" : `^(?:${ways.join("|")})${silentLetters}$`, "u");
}

function onsetsOf(onset: string): readonly string[] {
  const single = onsetLetters[onset];
  if (single !== undefined) return single;
  const second = clusterLetters[onset.slice(-1)];
  const first = onsetLetters[onset.slice(0, -1)];
  return second === undefined || first === undefined
    ? ["(?!)"]
    : first.map((letter) => `${letter}${second}`);
}

function withoutMarks(spelling: string): string {
  return spelling.normalize("NFD").replaceAll(/\p{Mark}/gu, "");
}
