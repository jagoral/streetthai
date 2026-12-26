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
  /** The words that start a row, for a line whose rows follow its sentences. */
  readonly starts?: readonly number[];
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
 * that brings it to the others and leaves the title as it is. With `meanings` a word takes at least the width
 * of what stands under it. `sentences` are the words that open a new sentence: a row starts there when the
 * words stay as large and in as many rows.
 */
export function fitCardLine(
  syllables: readonly Syllable[],
  room: CardRoom,
  meanings?: CardMeanings,
  sentences: readonly number[] = [],
): CardFit {
  const words = wordsOfLine(syllables);
  const at = (letters: number): LineAtSize => ({
    words: words.map((word, index) =>
      Math.max(widthOf(word, letters), leastWidth(meanings, index, letters) ?? 0),
    ),
    gap: phraseGaps.word * letters,
  });
  const rowsAt = (letters: number) => rowsOf(at(letters), room.width);
  const meantFrom = (letters: number, starts: readonly number[]) =>
    meanings && meantRows(words, starts, phraseSizeAt(letters), meanings.height);
  const meantAt = (letters: number) => meantFrom(letters, evenStarts(at(letters), room.width));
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
    meanings === undefined
      ? rowsAt(letters) * phraseSizeAt(letters).rowHeight
      : heightOf(meantAt(letters));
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
  const bySentence = (fit: CardFit): CardFit => {
    const letters = fit.size.word;
    const line = at(letters);
    const starts = sentenceRows(line, evenStarts(line, room.width), sentences, room.width);
    if (starts === undefined) return fit;
    const meant = meantFrom(letters, starts);
    const height = heightOf(meant);
    const isHigher = height > heightOf(fit.meant) && height > room.heights[fit.title];
    if (isHigher) return fit;
    const width = Math.min(room.width, Math.ceil(Math.max(...rowWidths(line, starts))) + 1);
    return { ...fit, starts, width, ...(meant !== undefined && { meant }) };
  };
  const found = largest(inWidth);
  if (found === undefined) return bySentence(fitted(smallest, "small", false));
  if (!leavesLastAlone(at(found.size.word), room.width)) return bySentence(found);
  const together = largest(
    sizesTogether.filter((letters) => {
      const line = at(letters);
      return Math.max(...line.words) <= room.width && !leavesLastAlone(line, room.width);
    }),
  );
  return bySentence(together?.title === found.title ? together : found);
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

/** The first word of each row, when the rows are even. */
function evenStarts(line: LineAtSize, full: number): readonly number[] {
  return startsOf(line, evenWidth(line, rowsOf(line, full), full) ?? full);
}

/**
 * The rows that start with the most sentences, and of those the most even ones, or `undefined` when `even`
 * starts with as many. They are as many rows as before, and neither the last word nor a short first one gets
 * a row to itself.
 */
function sentenceRows(
  line: LineAtSize,
  even: readonly number[],
  sentences: readonly number[],
  full: number,
): readonly number[] | undefined {
  const opened = (starts: readonly number[]) =>
    starts.filter((start) => sentences.includes(start)).length;
  const last = line.words.length - 1;
  const [best] = waysToStart(even.length, line.words.length)
    .filter((starts) => opened(starts) > opened(even) && starts.at(-1) !== last)
    .map((starts) => ({ starts, opened: opened(starts), widths: rowWidths(line, starts) }))
    .filter(({ starts, widths }) => Math.max(...widths) <= full && !isShortWordOver(starts, widths))
    .map((way) => ({ ...way, uneven: way.widths.reduce((sum, width) => sum + width ** 2, 0) }))
    .toSorted((one, other) => other.opened - one.opened || one.uneven - other.uneven);
  return best?.starts;
}

/** Whether the first word stands alone over a row that is more than twice as wide. */
function isShortWordOver(starts: readonly number[], [first = 0, next = 0]: readonly number[]) {
  return starts[1] === 1 && first * 2 < next;
}

/** Every way to divide `words` words into `rows` rows, as the first word of each row. */
function waysToStart(rows: number, words: number): readonly (readonly number[])[] {
  if (rows === 1) return [[0]];
  return waysToStart(rows - 1, words).flatMap((starts) => {
    const next = (starts.at(-1) ?? 0) + 1;
    return Array.from({ length: words - next }, (_, more) => [...starts, next + more]);
  });
}

function rowWidths({ words, gap }: LineAtSize, starts: readonly number[]): readonly number[] {
  return starts.map((from, row) => {
    const inRow = words.slice(from, starts[row + 1]);
    return inRow.reduce((total, word) => total + word, gap * (inRow.length - 1));
  });
}

function heightOf(meant: readonly MeantRow[] = []): number {
  return meant.reduce((total, { height }) => total + height, 0);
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
