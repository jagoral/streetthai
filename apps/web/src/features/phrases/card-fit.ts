import type { Syllable } from "@streetthai/content";
import { phraseSizeAt, soundWidth, type PhraseSize } from "@streetthai/ui";
import { phraseGaps, wordsOfLine } from "../../components/tone-syllables.tsx";

/** The space for the words and strokes of the large line of a Phrase Card, in px. */
export interface CardRoom {
  readonly width: number;
  /** The height that is left on the screen with the title in its large and in its small size. */
  readonly heights: Readonly<Record<CardTitle, number>>;
}

export type CardTitle = "large" | "small";

export interface CardFit {
  readonly size: PhraseSize;
  /** The width that makes the rows even, or `undefined` for a line that takes the whole row. */
  readonly width: number | undefined;
  readonly rows: number;
  readonly title: CardTitle;
  /** Whether everything stands on the screen. Without it the page scrolls. */
  readonly fits: boolean;
}

/**
 * Sets the large line as large as the screen has room for. The words get smaller in steps, then the title
 * does. Two rows come before three as long as the words stay at 30 px, and no word is broken while a size
 * fits it. When the last word would have a row to itself, the words get smaller too, down to 34 px, as long as
 * that brings it to the others and leaves the title as it is.
 */
export function fitCardLine(syllables: readonly Syllable[], room: CardRoom): CardFit {
  const words = wordsOfLine(syllables);
  const at = (letters: number): LineAtSize => ({
    words: words.map((word) => widthOf(word, letters)),
    gap: phraseGaps.word * letters,
  });
  const rowsAt = (letters: number) => rowsOf(at(letters), room.width);
  const mostRows = rowsAt(leastInTwoRows) <= 2 ? 2 : Number.POSITIVE_INFINITY;
  const inWidth = letterSizes.filter((letters) => Math.max(...at(letters).words) <= room.width);
  const fitted = (letters: number, title: CardTitle, fits: boolean): CardFit => {
    const rows = rowsAt(letters);
    return {
      size: phraseSizeAt(letters),
      width: evenWidth(at(letters), rows, room.width),
      rows,
      title,
      fits,
    };
  };
  const largest = (sizes: readonly number[]): CardFit | undefined => {
    for (const title of ["large", "small"] as const) {
      const found = sizes.find((letters) => {
        const rows = rowsAt(letters);
        return rows <= mostRows && rows * phraseSizeAt(letters).rowHeight <= room.heights[title];
      });
      if (found !== undefined) return fitted(found, title, true);
    }
    return undefined;
  };
  const found = largest(inWidth);
  if (found === undefined) return fitted(smallest, "small", false);
  if (!leavesLastAlone(at(found.size.word), room.width)) return found;
  const together = largest(
    sizesTogether.filter((letters) => {
      const line = at(letters);
      return Math.max(...line.words) <= room.width && !leavesLastAlone(line, room.width);
    }),
  );
  return together?.title === found.title ? together : found;
}

const smallest = 23;
const letterSizes = [48, 40, 34, 30, 26, smallest] as const;
/** Three rows come only when two would need smaller words than this, in px. */
const leastInTwoRows = 30;
/**
 * The sizes that bring the last word to the others, in px. They go down in steps of one, so that the words
 * stay as large as the row allows.
 */
const sizesTogether = Array.from({ length: 48 - 34 + 1 }, (_, step) => 48 - step);

/** A browser may round each letter to whole pixels, so a letter gets at most this much wider, in px. */
const rounding = 0.5;

/** The words of a line at one size, in px. */
interface LineAtSize {
  readonly words: readonly number[];
  readonly gap: number;
}

/** The most that a word takes at a size, in px. */
function widthOf(word: readonly Syllable[], letters: number): number {
  return word.reduce((total, { soundSpelling, joinsNext }) => {
    const signs = soundSpelling.normalize("NFC").length + (joinsNext ? 1 : 0);
    const width = soundWidth(soundSpelling) + (joinsNext ? phraseGaps.join : 0);
    return total + width * letters + signs * rounding;
  }, 0);
}

function rowsOf({ words, gap }: LineAtSize, width: number): number {
  let rows = 1;
  let used = 0;
  for (const word of words) {
    const next = used === 0 ? word : used + gap + word;
    const isNew = used > 0 && next > width;
    if (isNew) rows += 1;
    used = isNew ? word : next;
  }
  return rows;
}

/** Whether the last word, which is mostly the polite word, has a row to itself. */
function leavesLastAlone(line: LineAtSize, full: number): boolean {
  const rows = rowsOf(line, full);
  const others = { ...line, words: line.words.slice(0, -1) };
  return rows > 1 && rowsOf(others, evenWidth(line, rows, full) ?? full) < rows;
}

/** The least width in px that still gives as many rows. */
function evenWidth(line: LineAtSize, rows: number, full: number): number | undefined {
  let [narrow, wide] = [Math.max(...line.words), full];
  if (rows === 1 || narrow >= wide) return undefined;
  for (let step = 0; step < 12; step += 1) {
    const middle = (narrow + wide) / 2;
    if (rowsOf(line, middle) > rows) narrow = middle;
    else wide = middle;
  }
  return Math.min(full, Math.ceil(wide) + 1);
}
