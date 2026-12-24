import type { Tone } from "./design-tokens.ts";
import { soundWidth } from "./sound-widths.ts";
import { toneStrokeTop, type PhraseSize } from "./tone-strokes.ts";

/** What a line needs to know about one syllable. */
export interface LineSyllable {
  readonly soundSpelling: string;
  readonly tone: Tone;
  readonly joinsNext: boolean;
}

export type LineLook = keyof typeof looks;

export interface FitLineOptions {
  readonly syllables: readonly LineSyllable[];
  /** The width and height the line may take, in px. */
  readonly width: number;
  readonly room: number;
  /** The largest word, and the largest word when the line stands in two rows. */
  readonly largest: number;
  readonly largestInTwoRows: number;
  /** Below this word size the line takes two rows. */
  readonly smallest?: number;
  /** How many syllables the first of two rows holds, where the sense breaks. */
  readonly firstRow?: number | undefined;
  /** `home` has the thinner strokes of the one giant phrase on Home. */
  readonly look?: LineLook;
}

export interface FittedRow {
  /** Where the row starts and ends among the syllables, the end not included. */
  readonly from: number;
  readonly to: number;
  readonly size: PhraseSize;
}

export interface FittedLine {
  readonly rows: readonly FittedRow[];
  /** The space between two rows, in px. */
  readonly gap: number;
  readonly height: number;
}

/** The space between two words, and between two joined syllables, in em. */
export const lineWordGap = 0.42;
export const lineJoinGap = lineWordGap * 0.6;

/**
 * The size of a line whose words all stand on one baseline: the largest that fits `width` on one row
 * and `room` in height. A line too long for `smallest` takes two rows, broken where the sense breaks
 * and never inside a word, and each row's strokes start right under its own words. When even the
 * smallest size is taller than `room`, the line keeps that size and its stage scrolls.
 */
export function fitLine({
  syllables,
  width,
  room,
  largest,
  largestInTwoRows,
  smallest = 40,
  firstRow,
  look = "stage",
}: FitLineOptions): FittedLine {
  const oneRow = largestFitting(syllables, width, largest, smallest);
  if (oneRow !== undefined) {
    let word = oneRow;
    while (lineSize(word, look).rowHeight > room && word > leastInRoom) word -= 1;
    const size = lineSize(word, look);
    return { rows: [{ from: 0, to: syllables.length, size }], gap: 0, height: size.rowHeight };
  }
  return twoRows(syllables, firstRow ?? middleBreak(syllables), {
    width,
    room,
    largest: Math.min(largest, largestInTwoRows),
  });
}

/** The largest whole word size from `largest` down to `smallest` at which the line fits one row. */
export function largestFitting(
  syllables: readonly LineSyllable[],
  width: number,
  largest: number,
  smallest: number,
): number | undefined {
  const fitting = Math.min(largest, Math.floor(width / lineWidth(syllables)));
  return fitting >= smallest ? fitting : undefined;
}

/** The width of a line on one row, in em of its word size. */
export function lineWidth(syllables: readonly LineSyllable[]): number {
  return syllables.reduce((total, { soundSpelling, joinsNext }, index) => {
    const gap = joinsNext ? lineJoinGap : lineWordGap;
    return total + soundWidth(soundSpelling) + (index < syllables.length - 1 ? gap : 0);
  }, 0);
}

/** Every length of a line at one word size. The words share one baseline above the strokes. */
export function lineSize(word: number, look: LineLook = "stage"): PhraseSize {
  const { high, highWhenSmall, stroke, ball, ring } = looks[look];
  return sized(word, {
    high: word * (word >= smallWord ? high : highWhenSmall),
    stroke: Math.max(thinnestStroke, Math.round(word * stroke)),
    ball: Math.round(word * ball),
    ring: Math.round(word * ring),
  });
}

const looks = {
  stage: { high: 1.45, highWhenSmall: 1.25, stroke: 0.29, ball: 0.36, ring: 0.3 },
  home: { high: 1.3, highWhenSmall: 1.3, stroke: 0.25, ball: 0.33, ring: 0.27 },
} as const;

const smallWord = 34;
const thinnestStroke = 4;
const leastInRoom = 28;
const leastInTwoRows = 23;
const highInTwoRows = 1.2;
const topSpace = 6;
const strokeOffset = 0.04;

interface DrawnSize {
  readonly high: number;
  readonly stroke: number;
  /** Half the width of the riding ball, and of the waiting ring to the middle of its line. */
  readonly ball: number;
  readonly ring: number;
}

function sized(word: number, { high, stroke, ball, ring }: DrawnSize, unused = 0): PhraseSize {
  const lift = word * 0.25 + Math.max(stroke / 2 + 4, ball * 0.8) - unused * high;
  return {
    word,
    wordLineHeight: word * 1.3,
    high,
    stroke,
    rowHeight: Math.round(word * 0.82 + lift + high + 12),
    strokesTop: word * 0.82 + lift + topSpace - strokeOffset * high,
    wordToStroke: 0,
    wordsTop: topSpace - word * 0.218,
    ring: ring * 2.42,
    ringLine: ring * 0.42,
    ball: ball * 2,
    ballEdge: 4,
  };
}

interface TwoRowSpace {
  readonly width: number;
  readonly room: number;
  readonly largest: number;
}

function twoRows(
  syllables: readonly LineSyllable[],
  cut: number,
  { width, room, largest }: TwoRowSpace,
): FittedLine {
  const parts = [syllables.slice(0, cut), syllables.slice(cut)];
  const unused = parts.map((part) =>
    Math.max(0, Math.min(...part.map(({ tone }) => toneStrokeTop(tone))) - strokeOffset),
  );
  const sizesAt = (word: number) => {
    const { stroke, ball, ring } = lineSize(word);
    const drawn = { high: word * highInTwoRows, stroke, ball: ball / 2, ring: ring / 2.42 };
    return unused.map((share) => sized(word, drawn, share));
  };
  const widest = Math.max(...parts.map(lineWidth));
  let word = Math.max(leastInTwoRows, Math.min(largest, Math.floor(width / widest)));
  while (word > leastInTwoRows && heightOf(sizesAt(word)) + word * 0.7 > room) word -= 1;
  const sizes = sizesAt(word);
  const gap = Math.round(Math.max(word * 0.7, Math.min(word * 1.1, room - heightOf(sizes) - 8)));
  const rows = sizes.map((size, index) => ({
    from: index === 0 ? 0 : cut,
    to: index === 0 ? cut : syllables.length,
    size,
  }));
  return { rows, gap, height: heightOf(sizes) + gap };
}

function heightOf(sizes: readonly PhraseSize[]): number {
  return sizes.reduce((total, { rowHeight }) => total + rowHeight, 0);
}

function middleBreak(syllables: readonly LineSyllable[]): number {
  let best = { cut: Math.ceil(syllables.length / 2), uneven: Number.POSITIVE_INFINITY };
  for (let cut = 2; cut < syllables.length - 1; cut += 1) {
    if (syllables[cut - 1]?.joinsNext === true) continue;
    const uneven = Math.abs(wordsWidth(syllables.slice(0, cut)) - wordsWidth(syllables.slice(cut)));
    if (uneven < best.uneven) best = { cut, uneven };
  }
  return best.cut;
}

function wordsWidth(syllables: readonly LineSyllable[]): number {
  return syllables.reduce((total, { soundSpelling }) => total + soundWidth(soundSpelling), 0);
}
