import type { Syllable } from "@streetthai/content";
import {
  phraseSizeAt,
  placeUnder,
  rowWidths,
  sentenceRows,
  soundWidth,
  toneStrokeBottom,
  type LineAtSize,
  type PhraseSize,
} from "@streetthai/ui";
import {
  phraseGaps,
  wordsOfLine,
  type MeaningPlace,
  type MeantRow,
} from "../../components/tone-syllables.tsx";

/** The space for the words and strokes of the large line of a Phrase Card, in px. */
export interface CardRoom {
  readonly width: number;
  /** The height that is left on the screen with the title in its large and in its small size. */
  readonly heights: Readonly<Record<CardTitle, number>>;
  /** How much the page may scroll so that a new sentence still starts a row, in px. */
  readonly slack?: number;
  /** The air around the words in px, with either title, that a meaning in two rows may take. */
  readonly air?: Readonly<Record<CardTitle, number>>;
}

/** The meanings under the words of the line, one for each word. */
export interface CardMeanings {
  /** How wide each one is, in px. */
  readonly widths: readonly number[];
  /** The least space between two of them, in px. */
  readonly gap: number;
  /** The height of the line that they stand on, in px. */
  readonly height: number;
  /** How wide each one is in two rows, in px, or `undefined` for a meaning of one word. */
  readonly broken?: readonly (number | undefined)[];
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
  /** Where each word and its meaning stand, for a line with meanings. */
  readonly places?: readonly MeaningPlace[];
}

/**
 * Sets the large line as large as the screen has room for. The words get smaller in steps, then the title
 * does. Two rows come before three as long as the words stay at 30 px, and no word is broken while a size
 * fits it. When the last word would have a row to itself, the words get smaller too, down to 34 px, as long as
 * that brings it to the others and leaves the title as it is. With `meanings` a word takes at least the width
 * of what stands under it. `sentences` are the words that open a new sentence: a row starts there when the
 * words stay as large and in as many rows. That may make the page scroll by the `slack` of the room.
 * Last, each meaning gets its place. One that still leaves a hole before the next word takes two rows, but only
 * where the page has the room for it.
 */
export function fitCardLine(
  syllables: readonly Syllable[],
  { slack = 0, ...room }: CardRoom,
  meanings?: CardMeanings,
  sentences: readonly number[] = [],
): CardFit {
  const placed = (fit: CardFit) =>
    meanings === undefined ? fit : withPlaces(fit, wordsOfLine(syllables), room, meanings);
  const fit = fitInRoom(syllables, room, meanings, sentences);
  if (slack === 0 || sentences.length === 0 || fit.starts !== undefined) return placed(fit);
  const { large, small } = room.heights;
  const heights = { large: large + slack, small: small + slack };
  const looser = fitInRoom(syllables, { ...room, heights }, meanings, sentences);
  if (looser.starts === undefined) return placed(fit);
  const height = looser.meant ? heightOf(looser.meant) : looser.rows * looser.size.rowHeight;
  return placed({ ...looser, fits: looser.fits && height <= room.heights[looser.title] });
}

/**
 * The width in px that makes the rows of a line even, or `undefined` for a line in one row. It is for a list,
 * where every line keeps its size: `words` are as wide as they stand there, so it never brings a row more.
 */
export function evenRowsWidth(line: LineAtSize, full: number): number | undefined {
  return evenWidth(line, rowsOf(line, full), full);
}

/**
 * The least width of a word of `letters` px, so that its meaning keeps its space to the next one, or `undefined`
 * without a meaning. The words have a space of their own between them.
 */
function leastWidth(
  meanings: Pick<CardMeanings, "widths" | "gap"> | undefined,
  index: number,
  letters: number,
): number | undefined {
  const width = meanings?.widths[index];
  if (meanings === undefined || width === undefined) return undefined;
  return width + Math.max(0, meanings.gap - phraseGaps.word * letters);
}

function fitInRoom(
  syllables: readonly Syllable[],
  room: CardRoom,
  meanings: CardMeanings | undefined,
  sentences: readonly number[],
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
    return {
      ...fit,
      starts,
      width,
      ...(meant !== undefined && { meant }),
    };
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

/** Gives each word and its meaning their places in the rows of a line that has its size. */
function withPlaces(
  fit: CardFit,
  words: readonly (readonly Syllable[])[],
  room: CardRoom,
  meanings: CardMeanings,
): CardFit {
  const letters = fit.size.word;
  const higher = secondRow * meanings.height;
  const wordGap = phraseGaps.word * letters;
  const boxes = words.map((word) => drawnWidth(word) * letters);
  const air = room.air?.[fit.title] ?? 0;
  let free = fit.fits
    ? room.heights[fit.title] + air - heightOf(fit.meant)
    : Number.POSITIVE_INFINITY;
  const rows = (fit.meant ?? []).map((row) => {
    const inRow = boxes.slice(row.from, row.to);
    const texts = inRow.map((_box, index) => meanings.widths[row.from + index] ?? 0);
    if (Math.max(...inRow) > room.width) return { row, places: inRow.map(() => ({})) };
    const place = (widths: readonly number[]) =>
      placeUnder(inRow, { widths, gap: meanings.gap }, wordGap);
    const { advances } = place(texts);
    const broken = inRow.map((box, index) => {
      const isHole = index < inRow.length - 1 && (advances[index] ?? 0) - box > wordGap + leastHole;
      return isHole ? meanings.broken?.[row.from + index] : undefined;
    });
    const takesTwo = higher <= free && broken.some((width) => width !== undefined);
    if (takesTwo) free -= higher;
    const { advances: moves, lefts } = takesTwo
      ? place(texts.map((text, index) => broken[index] ?? text))
      : place(texts);
    return {
      row: takesTwo ? { ...row, height: row.height + higher } : row,
      places: inRow.map((_box, index): MeaningPlace => {
        const width = takesTwo ? broken[index] : undefined;
        return {
          left: lefts[index] ?? 0,
          ...(index < inRow.length - 1 && { minWidth: (moves[index] ?? 0) - wordGap }),
          ...(width !== undefined && { width }),
        };
      }),
    };
  });
  return {
    ...fit,
    meant: rows.map(({ row }) => row),
    places: rows.flatMap(({ places }) => places),
  };
}

/** How much higher a meaning in two rows is, for each px of its usual height: twice 18 in the place of 20. */
const secondRow = 0.8;
/** How much wider than usual the space before the next word is, in px, when it looks like a hole. */
const leastHole = 8;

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

/** The most that a word takes at a size, in px. */
function widthOf(word: readonly Syllable[], letters: number): number {
  return word.reduce((total, { soundSpelling, joinsNext }) => {
    const signs = soundSpelling.normalize("NFC").length + (joinsNext ? 1 : 0);
    const width = soundWidth(soundSpelling) + (joinsNext ? phraseGaps.join : 0);
    return total + width * letters + signs * rounding;
  }, 0);
}

/** The width that a word is drawn with, in em. */
function drawnWidth(word: readonly Syllable[]): number {
  return word.reduce(
    (total, { soundSpelling, joinsNext }) =>
      total + soundWidth(soundSpelling) + (joinsNext ? phraseGaps.join : 0),
    0,
  );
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
