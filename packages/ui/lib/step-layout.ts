import { toneStrokeBottom, toneStrokeTop, type PhraseSize } from "./tone-strokes.ts";
import {
  largestFitting,
  lineWidth,
  lineWordGap,
  spokenWords,
  widthWithMeanings,
  wordAdvances,
  type LineSyllable,
  type MeaningsBelow,
} from "./word-line.ts";

/** One step of a Build-up: a line, and how wide the meaning of each of its words is. */
export interface StepLine {
  readonly syllables: readonly LineSyllable[];
  /** In px. Empty for a step that shows no meanings. */
  readonly meanings: readonly number[];
  /** How many syllables the first of two rows holds, where the content names the better break. */
  readonly firstRow?: number | undefined;
  /** The height in px that is left for the line, between the title and what stands under it. */
  readonly room: number;
}

export interface StepRoom {
  readonly width: number;
  /** The largest word of any step, in px. */
  readonly largest: number;
  /** How high the lines of meanings are, and the least space between two meanings, in px. */
  readonly meaningHeight: number;
  readonly meaningGap: number;
  /** The widest ring at the start of a line, in px. */
  readonly ring?: number;
}

/** Where one word of a step stands. All lengths are in px from the top left of the line. */
export interface PlacedWord {
  readonly x: number;
  readonly y: number;
  readonly row: number;
  readonly size: PhraseSize;
  /** Where its meaning stands under the word, from the top of the word. */
  readonly meaningTop: number;
  /** Where its meaning starts, from the start of the word, when that is not the same place. */
  readonly meaningLeft?: number | undefined;
}

export interface StepLayout {
  /** The words in the order they are said. */
  readonly words: readonly PlacedWord[];
  readonly word: number;
  readonly rows: number;
  readonly height: number;
}

/**
 * Lays out every step of a Build-up. A step takes one row as large as it fits, two rows when one would need
 * words under 40 px, and three when two would need words under 30. No step has larger words than the one
 * before. A line that is too high for its room gets smaller, down to 24 px, and then the page scrolls.
 */
export function layOutSteps(steps: readonly StepLine[], room: StepRoom): readonly StepLayout[] {
  let largest = room.largest;
  return steps.map((step) => {
    const layout = layOutStep(step, { ...room, largest });
    largest = layout.word;
    return layout;
  });
}

/** Every length of a word of a Build-up. `unused` is the share of the stroke height that its row leaves empty at the top. */
export function stepSize(word: number, unused = 0, largestRing = 42): PhraseSize {
  const high = strokeHeight;
  const ring = Math.min(largestRing, word * 0.7);
  const strokesTop = word * 1.327 + 10 - unused * word * high;
  return {
    word,
    wordLineHeight: word * 1.3,
    high: word * high,
    stroke: word * strokeWidth,
    rowHeight: strokesTop + word * high + word * 0.173 + 7.4,
    strokesTop,
    wordsTop: word * -0.172,
    ring,
    ringLine: Math.round(ring * 0.16),
    ball: ring,
    ballEdge: Math.max(2, Math.round(ring * 0.1)),
  };
}

const strokeHeight = 1.3;
const strokeWidth = 0.29;
/** The end of the last stroke is round and stands out of its word. */
const roundEnd = 8;
const oneRowFrom = 40;
const twoRowsFrom = 30;
const smallest = 24;
const rowGap = 0.6;
const highestUnused = 0.06;
/** Meanings stand close under the strokes that end no lower than a falling one. Shorter strokes pull them up. */
const lowestUnused = toneStrokeBottom("falling");

function layOutStep(step: StepLine, room: StepRoom): StepLayout {
  const { syllables } = step;
  const width = room.width - roundEnd;
  const words = spokenWords(syllables);
  const below = { widths: step.meanings, gap: room.meaningGap, height: 0 };
  const fitted = (cuts: readonly number[]) => fittedWord(words, cuts, { width, below }, room);
  const choices = [1, 2, 3].map((rows) => {
    const cuts = waysToBreak(words, rows, step.firstRow);
    const sized = cuts.map((cut) => ({ cut, word: fitted(cut) }));
    return sized.reduce<Choice | undefined>(
      (best, one) => (best === undefined || isBetter(one, best, words) ? one : best),
      undefined,
    );
  });
  const [one, two, three] = choices;
  const chosen =
    one !== undefined && one.word >= Math.min(oneRowFrom, room.largest)
      ? one
      : two !== undefined &&
          (two.word >= Math.min(twoRowsFrom, room.largest) || three === undefined)
        ? two
        : (three ?? one);
  if (chosen === undefined) return { words: [], word: room.largest, rows: 0, height: 0 };
  let word = Math.max(smallest, chosen.word);
  while (
    word > smallest &&
    placeRows(words, chosen.cut, word, { below, room }).height > step.room
  ) {
    word -= 1;
  }
  return placeRows(words, chosen.cut, word, { below, room });
}

type Words = readonly (readonly LineSyllable[])[];

interface Choice {
  /** Where each row after the first starts among the words. */
  readonly cut: readonly number[];
  readonly word: number;
}

interface Fitting {
  readonly width: number;
  readonly below: MeaningsBelow;
}

function rowsOf<Item>(
  items: readonly Item[],
  cut: readonly number[],
): readonly (readonly Item[])[] {
  const starts = [0, ...cut];
  return starts.map((start, index) => items.slice(start, starts[index + 1]));
}

/** The largest whole word size at which every row fits the width. */
function fittedWord(
  words: Words,
  cut: readonly number[],
  { width, below }: Fitting,
  { largest }: StepRoom,
): number {
  const meanings = rowsOf(below.widths, cut);
  return Math.min(
    ...rowsOf(words, cut).map((row, index) => {
      const syllables = row.flat();
      const widths = meanings[index] ?? [];
      let word = largestFitting(syllables, width, largest, 1) ?? 1;
      while (word > 1 && widthWithMeanings(syllables, word, { ...below, widths }) > width)
        word -= 1;
      return word;
    }),
  );
}

function waysToBreak(
  words: Words,
  rows: number,
  firstRow: number | undefined,
): readonly (readonly number[])[] {
  if (rows === 1) return [[]];
  const places = words.map((_word, index) => index).slice(1);
  if (rows === 2) {
    const named = firstRow === undefined ? -1 : wordAt(words, firstRow);
    return named > 0 ? [[named]] : places.map((place) => [place]);
  }
  return places.flatMap((first) =>
    places.filter((second) => second > first).map((second) => [first, second]),
  );
}

/** Which word starts at a syllable, or -1 when none does. */
function wordAt(words: Words, syllable: number): number {
  let start = 0;
  return words.findIndex((word) => {
    const starts = start === syllable;
    start += word.length;
    return starts;
  });
}

function isBetter(one: Choice, best: Choice, words: Words): boolean {
  if (one.word !== best.word) return one.word > best.word;
  return unevenness(words, one.cut) < unevenness(words, best.cut);
}

function unevenness(words: Words, cut: readonly number[]): number {
  const widths = rowsOf(words, cut).map((row) => lineWidth(row.flat()));
  return Math.max(...widths) - Math.min(...widths);
}

interface Placing {
  readonly below: MeaningsBelow;
  readonly room: StepRoom;
}

function placeRows(
  words: Words,
  cut: readonly number[],
  word: number,
  { below, room }: Placing,
): StepLayout {
  const meanings = rowsOf(below.widths, cut);
  let y = 0;
  let height = 0;
  const placed = rowsOf(words, cut).flatMap((row, index) => {
    const syllables = row.flat();
    const top = Math.min(...syllables.map(({ tone }) => toneStrokeTop(tone)));
    const size = stepSize(word, Math.max(0, top - highestUnused), room.ring);
    const bottom = Math.max(...syllables.map(({ tone }) => toneStrokeBottom(tone)));
    const meaningTop = size.rowHeight - Math.max(0, lowestUnused - bottom) * size.high;
    const advances = wordAdvances(
      syllables,
      word,
      { ...below, widths: meanings[index] ?? [] },
      lineWordGap * word,
    );
    let x = 0;
    const line = advances.map((advance): PlacedWord => {
      const place = { x, y, row: index, size, meaningTop };
      x += advance;
      return place;
    });
    height = y + (below.widths.length > 0 ? meaningTop + room.meaningHeight : size.rowHeight);
    y = height + word * rowGap;
    return line;
  });
  return { words: placed, word, rows: cut.length + 1, height };
}
