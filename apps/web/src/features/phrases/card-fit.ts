import type { Syllable } from "@streetthai/content";
import { phraseSizeAt, soundWidth, toneStrokeBottom, type PhraseSize } from "@streetthai/ui";
import { phraseGaps, wordsOfLine, type MeantRow } from "../../components/tone-syllables.tsx";

/** The space for the words and strokes of the large line of a Phrase Card, in px. */
export interface CardRoom {
  readonly width: number;
  /** The height that is left on the screen with the title in its large and in its small size. */
  readonly heights: Readonly<Record<CardTitle, number>>;
}

/** The meanings under the words of the line, one for each word. */
export interface CardMeanings {
  /** How wide each one is, in px. */
  readonly widths: readonly number[];
  /** The least space between two of them, in px. */
  readonly gap: number;
  /** The height of the line that they stand on, in px. */
  readonly height: number;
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
  /** The rows, for a line with meanings. */
  readonly meant?: readonly MeantRow[];
}

/**
 * Sets the large line as large as the screen has room for. The words get smaller in steps, then the title
 * does. Two rows come before three as long as the words stay at 30 px, and no word is broken while a size
 * fits it. When the last word would have a row to itself, the words get smaller too, down to 34 px, as long as
 * that brings it to the others and leaves the title as it is. The first word is brought to the others in the
 * same way, but only when that saves a row. With `meanings` a word takes at least the width of what stands
 * under it.
 */
export function fitCardLine(
  syllables: readonly Syllable[],
  room: CardRoom,
  meanings?: CardMeanings,
): CardFit {
  const words = wordsOfLine(syllables);
  const at = (letters: number): LineAtSize => ({
    words: words.map((word, index) =>
      Math.max(widthOf(word, letters), leastWidth(meanings, index, letters) ?? 0),
    ),
    gap: phraseGaps.word * letters,
  });
  const rowsAt = (letters: number) => rowsOf(at(letters), room.width);
  const meantAt = (letters: number): readonly MeantRow[] | undefined => {
    if (meanings === undefined) return undefined;
    const line = at(letters);
    const width = evenWidth(line, rowsAt(letters), room.width) ?? room.width;
    return meantRows(words, startsOf(line, width), phraseSizeAt(letters), meanings.height);
  };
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
      ...(meanings !== undefined && { meant: meantAt(letters) ?? [] }),
    };
  };
  const heightAt = (letters: number): number =>
    meantAt(letters)?.reduce((total, { height }) => total + height, 0) ??
    rowsAt(letters) * phraseSizeAt(letters).rowHeight;
  const largest = (sizes: readonly number[]): CardFit | undefined => {
    for (const title of ["large", "small"] as const) {
      const found = sizes.find((letters) => {
        const rows = rowsAt(letters);
        return rows <= mostRows && heightAt(letters) <= room.heights[title];
      });
      if (found !== undefined) return fitted(found, title, true);
    }
    return undefined;
  };
  const found = largest(inWidth);
  if (found === undefined) return fitted(smallest, "small", false);
  const alone = aloneIn(at(found.size.word), room.width);
  if (!alone.first && !alone.last) return found;
  const together = largest(
    sizesTogether.filter((letters) => {
      const line = at(letters);
      const now = aloneIn(line, room.width);
      const savesRow = rowsOf(line, room.width) < found.rows;
      return (
        Math.max(...line.words) <= room.width &&
        !now.last &&
        (alone.last || (savesRow && !now.first))
      );
    }),
  );
  return together?.title === found.title ? together : found;
}

/**
 * The least width of a word of `letters` px, so that its meaning keeps its space to the next one, or `undefined`
 * without a meaning. The words have a space of their own between them.
 */
export function leastWidth(
  meanings: Pick<CardMeanings, "widths" | "gap"> | undefined,
  index: number,
  letters: number,
): number | undefined {
  const width = meanings?.widths[index];
  if (meanings === undefined || width === undefined) return undefined;
  return width + Math.max(0, meanings.gap - phraseGaps.word * letters);
}

const smallest = 23;
const letterSizes = [48, 40, 34, 30, 26, smallest] as const;
/** Three rows come only when two would need smaller words than this, in px. */
const leastInTwoRows = 30;
/**
 * The sizes that bring the first or the last word to the others, in px. They go down in steps of one, so that the words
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

function rowsOf(line: LineAtSize, width: number): number {
  return startsOf(line, width).length;
}

/** The first word of each row. */
function startsOf({ words, gap }: LineAtSize, width: number): readonly number[] {
  const starts = [0];
  let used = 0;
  for (const [index, word] of words.entries()) {
    const next = used === 0 ? word : used + gap + word;
    const isNew = used > 0 && next > width;
    if (isNew) starts.push(index);
    used = isNew ? word : next;
  }
  return starts;
}

/** The rows with their meanings, each right under the lowest stroke of its own row. */
function meantRows(
  words: readonly (readonly Syllable[])[],
  starts: readonly number[],
  { word, high, strokesTop, ball }: PhraseSize,
  height: number,
): readonly MeantRow[] {
  return starts.map((from, row) => {
    const to = starts[row + 1] ?? words.length;
    const tones = words.slice(from, to).flatMap((said) => said.map(({ tone }) => tone));
    const lowest = Math.max(...tones.map(toneStrokeBottom));
    const meaningTop = strokesTop + lowest * high + ball / 2;
    const isLast = to === words.length;
    return {
      from,
      to,
      meaningTop,
      height: meaningTop + height + (isLast ? 0 : Math.max(leastRowGap, word * rowGap)),
    };
  });
}

/** The space between two rows with meanings, in em, and the least one in px, so that a meaning stays with its own row. */
const rowGap = 0.5;
const leastRowGap = 12;

/** Whether the first and the last word have a row to themselves. The last one is mostly the polite word. */
interface Alone {
  readonly first: boolean;
  readonly last: boolean;
}

function aloneIn(line: LineAtSize, full: number): Alone {
  const starts = startsOf(line, evenWidth(line, rowsOf(line, full), full) ?? full);
  const inRows = starts.length > 1;
  return {
    first: inRows && starts[1] === 1,
    last: inRows && starts.at(-1) === line.words.length - 1,
  };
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
