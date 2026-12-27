import { lineWidth, lineWordGap, spokenWords, type LineSyllable } from "@streetthai/ui";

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
    drawnWidths({ syllables, meanings }, word).reduce((sum, each) => sum + each, 0) <= width;
  for (let word = largest; word >= leastInOneRow; word -= 1) if (fitsOneRow(word)) return word;
  const widest = Math.max(...spokenWords(syllables).map(lineWidth));
  return Math.max(least, Math.min(largest, inMoreRows, Math.floor(width / widest)));
}

/**
 * The space after the third word from the end when the last word, most often the polite word, would stand alone
 * on its row: it leaves room for only half of the word before the last one, which then goes down with it.
 * `undefined` when no word has to move, or when the two do not fit one row.
 */
export function spaceBeforeLastTwo(
  { syllables, meanings, width }: Omit<AnswerWordSizeOptions, "largest">,
  size: number,
): number | undefined {
  const words = drawnWidths({ syllables, meanings }, size);
  const [last = 0, before = 0] = words.toReversed();
  if (before + last > width) return undefined;
  let row = 0;
  let beforeRow = 0;
  for (const word of words.slice(0, -1)) {
    beforeRow = row + word > width ? 0 : row;
    row = beforeRow + word;
  }
  const lastIsAlone = row + last > width;
  return lastIsAlone && beforeRow > 0 ? width - beforeRow - before / 2 : undefined;
}

/** How much of a row each word takes, in px: the word or its meaning, whichever is wider, and the space after it. */
function drawnWidths(
  { syllables, meanings }: Pick<AnswerWordSizeOptions, "syllables" | "meanings">,
  size: number,
): readonly number[] {
  return spokenWords(syllables).map((word, index, { length }) => {
    const isLast = index === length - 1;
    const spoken = (lineWidth(word) + (isLast ? 0 : lineWordGap)) * size;
    return Math.max(spoken, (meanings[index] ?? 0) + (isLast ? 0 : meaningGap));
  });
}

const leastInOneRow = 17;
const inMoreRows = 21;
const least = 16;
