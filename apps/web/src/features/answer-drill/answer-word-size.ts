import { lineWidth, spokenWords, widthWithMeanings, type LineSyllable } from "@streetthai/ui";

export interface AnswerWordSizeOptions {
  readonly syllables: readonly LineSyllable[];
  /** The width of the meaning of each word, in px. */
  readonly meanings: readonly number[];
  /** The width of a row, in px. */
  readonly width: number;
  readonly largest: number;
}

/** The least space between two meanings, in px. */
export const meaningGap = 10;

/**
 * The word size of an answer on a phone, in px: the largest one that fits one row. An answer that is too long
 * for that takes more rows, at a size at which its longest word still fits.
 */
export function answerWordSize({
  syllables,
  meanings,
  width,
  largest,
}: AnswerWordSizeOptions): number {
  const fitsOneRow = (word: number) =>
    widthWithMeanings(syllables, word, { widths: meanings, gap: meaningGap }) <= width;
  for (let word = largest; word >= leastInOneRow; word -= 1) if (fitsOneRow(word)) return word;
  const widest = Math.max(...spokenWords(syllables).map(lineWidth));
  return Math.max(least, Math.min(largest, inMoreRows, Math.floor(width / widest)));
}

const leastInOneRow = 20;
const inMoreRows = 21;
const least = 16;
