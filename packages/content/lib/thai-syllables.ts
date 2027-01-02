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
  const known = divided.get(syllables);
  if (known?.thai === thai) return known.spans;
  const spans = divideLine(thai, syllables);
  divided.set(syllables, { thai, spans });
  return spans;
}

interface DividedLine {
  readonly thai: string;
  readonly spans: readonly ThaiSpan[];
}

/** The division of each line by its Sound Spelling, because the checks and the pages ask for the same line many times. */
const divided = new WeakMap<readonly Syllable[], DividedLine>();

function divideLine(thai: string, syllables: readonly Syllable[]): readonly ThaiSpan[] {
  const spellings = syllables.map(({ soundSpelling }) => soundSpelling);
  const written = spellings.map(factsOf);

  function divide(index: number, after: number, vowel = ""): readonly (readonly ThaiSpan[])[] {
    const from = vowel === "" ? skipSpaces(thai, after) : after;
    const spelled = written[index];
    if (spelled === undefined) return from === thai.length && vowel === "" ? [[]] : [];
    const { pattern } = spelled;
    const spans = vowel === "" ? spansFrom(index, from, spelled) : spansAfter(vowel, from, pattern);
    const whole = spans.flatMap((span) =>
      divide(index + 1, span.to).map((rest) => [span, ...rest]),
    );
    const leading = thai.charAt(from);
    const isInside =
      vowel === "" &&
      aLeadingVowel.test(leading) &&
      spelled.isShortOpenA &&
      pattern.test(thai.charAt(from + 1));
    if (!isInside) return whole;
    const span = { from, to: from + 2 };
    return [...whole, ...divide(index + 1, span.to, leading).map((rest) => [span, ...rest])];
  }

  /** The spans that write a syllable whose vowel stands before the consonant at `from`. */
  function spansAfter(vowel: string, from: number, pattern: RegExp): readonly ThaiSpan[] {
    return spansThat(from, (to) => pattern.test(`${vowel}${thai.slice(from, to)}`));
  }

  function spansThat(from: number, fits: (to: number) => boolean): ThaiSpan[] {
    const spans: ThaiSpan[] = [];
    const last = Math.min(from + longestSyllable, thai.length);
    for (let to = from + 1; to <= last; to += 1) if (fits(to)) spans.push({ from, to });
    return spans;
  }

  function spansFrom(
    index: number,
    from: number,
    { pattern, isLinker }: SpellingFacts,
  ): readonly ThaiSpan[] {
    const spans = spansThat(from, (to) => pattern.test(thai.slice(from, to)));
    if (thai[from] === repeatMark && spellings[index] === spellings[index - 1]) {
      spans.push({ from, to: from + 1 });
    }
    if (
      isLinker &&
      written[index - 1]?.isClosed === true &&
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

/** What the spelling of a syllable says about the Thai that can write it. */
interface SpellingFacts {
  readonly pattern: RegExp;
  readonly isClosed: boolean;
  /** A syllable such as `sà` or `à`, which one consonant without a vowel can write. */
  readonly isShortOpenA: boolean;
  /** A syllable such as `sà` that can be said on a letter the syllable before it ends with. */
  readonly isLinker: boolean;
}

const facts = new Map<string, SpellingFacts>();

function factsOf(spelling: string): SpellingFacts {
  const known = facts.get(spelling);
  if (known !== undefined) return known;
  const letters = withoutMarks(spelling);
  const isShortOpenA = /^[^aeiouɔəɛʉ]*a$/u.test(letters);
  const found = {
    pattern: patternFor(letters),
    isClosed: /[ptkmng]$/u.test(spelling),
    isShortOpenA,
    isLinker: isShortOpenA && !letters.startsWith("a"),
  };
  facts.set(spelling, found);
  return found;
}

/** A pattern for every way Thai can write a syllable with these letters. Tone marks are not compared. */
function patternFor(letters: string): RegExp {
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
