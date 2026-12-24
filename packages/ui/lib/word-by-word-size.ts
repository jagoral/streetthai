import type { PhraseSize } from "./tone-strokes.ts";
import { widthWithMeanings, type LineSyllable } from "./word-line.ts";

export interface WordByWordOptions {
  readonly syllables: readonly LineSyllable[];
  /** The width of the meaning of each word, in px. */
  readonly meanings: readonly number[];
  /** The width the line may take, in px. */
  readonly width: number;
}

/** The space between two words of the line in More, in px. */
export const wordByWordGap = 9;

/**
 * The word size of the line in More: small enough for one row, or the largest one when the line is too
 * long for that. Such a line takes as many rows as it needs.
 */
export function wordByWordSize({ syllables, meanings, width }: WordByWordOptions): number {
  const fits = (word: number) =>
    widthWithMeanings(syllables, word, { widths: meanings, gap: wordByWordGap }, wordByWordGap) <=
    width;
  for (let word = largest; word >= smallest; word -= 1) if (fits(word)) return word;
  return largest;
}

/** Every length of a word of `word` px in More. `rowHeight` ends where its meaning starts. */
export function wordByWordLengths(word: number): PhraseSize {
  return {
    word,
    wordLineHeight: word * 1.3,
    high: word * 1.172,
    stroke: Math.round(word * 0.36),
    rowHeight: word * 3.43,
    strokesTop: word * 1.74,
    wordsTop: word * -0.172,
    ring: 0,
    ringLine: 0,
    ball: 0,
    ballEdge: 0,
  };
}

const largest = 25;
const smallest = 17;
