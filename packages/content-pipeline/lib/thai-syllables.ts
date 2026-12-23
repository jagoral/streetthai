import type { Syllable } from "@streetthai/content";
import {
  clusterLetters,
  finalLetters,
  onsetLetters,
  repeatMark,
  silentLetters,
  toneMark,
  vowelPatterns,
} from "./data/thai-spelling.ts";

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
 */
export function thaiSyllables(thai: string, syllables: readonly Syllable[]): readonly ThaiSpan[] {
  const spellings = syllables.map(({ soundSpelling }) => soundSpelling);
  const written = spellings.map(writtenAs);

  function divide(index: number, after: number): readonly (readonly ThaiSpan[])[] {
    const from = skipSpaces(thai, after);
    const pattern = written[index];
    if (pattern === undefined) return from === thai.length ? [[]] : [];
    return spansFrom(index, from, pattern).flatMap((span) =>
      divide(index + 1, span.to).map((rest) => [span, ...rest]),
    );
  }

  function spansFrom(index: number, from: number, pattern: RegExp): readonly ThaiSpan[] {
    const spans = Array.from({ length: longestSyllable }, (_, extra) => ({
      from,
      to: from + extra + 1,
    })).filter(({ to }) => to <= thai.length && pattern.test(thai.slice(from, to)));
    if (thai[from] === repeatMark && spellings[index] === spellings[index - 1]) {
      spans.push({ from, to: from + 1 });
    }
    if (index > 0 && isLinker(spellings[index]) && pattern.test(thai.slice(from - 1, from))) {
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

export interface WrittenOut {
  readonly text: string;
  readonly spans: readonly ThaiSpan[];
}

/**
 * The line with every mai yamok replaced by the syllable it repeats, because forced alignment gives
 * the mark itself almost no time.
 */
export function writeOutRepeats(thai: string, spans: readonly ThaiSpan[]): WrittenOut {
  let text = "";
  let copied = 0;
  let repeated = "";
  const moved = spans.map(({ from, to }) => {
    text += thai.slice(copied, from);
    const start = text.length - Math.max(0, copied - from);
    const letters = thai.slice(from, to);
    if (letters !== repeatMark) repeated = letters;
    text += letters === repeatMark ? repeated : thai.slice(Math.max(copied, from), to);
    copied = to;
    return { from: start, to: text.length };
  });
  return { text: text + thai.slice(copied), spans: moved };
}

const longestSyllable = 10;

function skipSpaces(thai: string, from: number): number {
  let next = from;
  while (thai[next] === " ") next += 1;
  return next;
}

/** A syllable such as `sà` that can be said on a letter the syllable before it ends with. */
function isLinker(spelling: string | undefined): boolean {
  return spelling !== undefined && /^[^aeiouɔəɛʉ]+a$/u.test(withoutMarks(spelling));
}

/** A pattern for every way Thai can write one Sound Spelling syllable. Tone marks are not compared. */
function writtenAs(spelling: string): RegExp {
  const letters = withoutMarks(spelling);
  const [, onset = "", rhyme = ""] = /^([^aeiouɔəɛʉ]*)(.*)$/u.exec(letters) ?? [];
  const ways = Object.entries(finalLetters).flatMap(([final, closing]) => {
    if (!rhyme.endsWith(final)) return [];
    const patterns = vowelPatterns[rhyme.slice(0, rhyme.length - final.length)] ?? [];
    return patterns
      .filter((pattern) => pattern.includes("F") === (final !== ""))
      .map((pattern) =>
        pattern
          .replace("O", `(?:${onsetsOf(onset).join("|")})`)
          .replace("T", toneMark)
          .replace("F", `(?:${closing.join("|")})`),
      );
  });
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
