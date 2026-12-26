import type { Tone } from "./design-tokens.ts";
import { sentenceRows } from "./sentence-rows.ts";
import { soundWidth } from "./sound-widths.ts";
import { toneStrokePoint, toneStrokeTop, type PhraseSize } from "./tone-strokes.ts";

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
  /**
   * The words that open a new sentence, by their place in the line. The second row starts there when the words
   * lose no more than a tenth of their size, which nobody sees.
   */
  readonly sentences?: readonly number[] | undefined;
  /** `home` has the thinner strokes of the one giant phrase on Home. */
  readonly look?: LineLook;
  /** The meanings that stand under the strokes. They make the words smaller, never the rows more. */
  readonly meanings?: MeaningsBelow | undefined;
}

export interface MeaningsBelow {
  /** The width of the meaning of each word, in px. */
  readonly widths: readonly number[];
  /** The least space between two meanings, in px. */
  readonly gap: number;
  /** The height that a line of meanings adds to its row, in px. */
  readonly height: number;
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
  sentences = [],
  look = "stage",
  meanings,
}: FitLineOptions): FittedLine {
  const oneRow = largestFitting(syllables, width, largest, smallest);
  if (oneRow !== undefined) {
    const below = meanings?.height ?? 0;
    const fits = (word: number) =>
      lineSize(word, look).rowHeight + below <= room &&
      (meanings === undefined || widthWithMeanings(syllables, word, meanings) <= width);
    let word = oneRow;
    while (!fits(word) && word > leastInRoom) word -= 1;
    const size = lineSize(word, look);
    const height = size.rowHeight + below;
    return { rows: [{ from: 0, to: syllables.length, size }], gap: 0, height };
  }
  const space = { width, room, largest: Math.min(largest, largestInTwoRows), meanings };
  const cut = firstRow ?? middleBreak(syllables);
  const even = twoRows(syllables, cut, space);
  const word = even.rows[0]?.size.word ?? leastInWidth;
  const least = Math.ceil(word * leastBySentence);
  const bySentence = sentenceCut(syllables, cut, sentences, least, space);
  if (bySentence === undefined) return even;
  const line = twoRows(syllables, bySentence, { ...space, largest: word });
  return (line.rows[0]?.size.word ?? 0) >= least ? line : even;
}

/**
 * How far each word moves the next one on, in px, when a meaning stands under it: its own width and the
 * space after it, or more when its meaning is wider. The last word has nothing after it.
 */
export function wordAdvances(
  syllables: readonly LineSyllable[],
  word: number,
  { widths, gap }: Pick<MeaningsBelow, "widths" | "gap">,
  wordGap = lineWordGap * word,
): readonly number[] {
  const said = spokenWords(syllables);
  return said.map((one, index) => {
    const [wide, meaning] = [lineWidth(one) * word, widths[index] ?? 0];
    const isLast = index === said.length - 1;
    return isLast ? Math.max(wide, meaning) : Math.max(wide + wordGap, meaning + gap);
  });
}

/** The width of a line on one row with a meaning under each word, in px. */
export function widthWithMeanings(...line: Parameters<typeof wordAdvances>): number {
  return wordAdvances(...line).reduce((total, advance) => total + advance, 0);
}

/** The syllables of a line, word by word. */
export function spokenWords<Said extends LineSyllable>(
  syllables: readonly Said[],
): readonly (readonly Said[])[] {
  const said: Said[][] = [];
  for (const [index, syllable] of syllables.entries()) {
    if (syllables[index - 1]?.joinsNext === true) said.at(-1)?.push(syllable);
    else said.push([syllable]);
  }
  return said;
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
const leastInWidth = 21;
const highInTwoRows = 1.2;
const leastBySentence = 0.9;
const topSpace = 6;
const strokeOffset = 0.04;
/** How far the tail of a p or a g hangs under its line, in em, and the least space between it and the ring. */
const letterTail = 0.24;
const ringClearance = 3;

interface DrawnSize {
  readonly high: number;
  readonly stroke: number;
  /** Half the width of the riding ball, and of the waiting ring to the middle of its line. */
  readonly ball: number;
  readonly ring: number;
}

function sized(word: number, { high, stroke, ball, ring }: DrawnSize, unused = 0): PhraseSize {
  const lift = liftOf(word, { stroke, ball }) - unused * high;
  return {
    word,
    wordLineHeight: word * 1.3,
    high,
    stroke,
    rowHeight: Math.round(word * 0.82 + lift + high + 12),
    strokesTop: word * 0.82 + lift + topSpace - strokeOffset * high,
    wordsTop: topSpace - word * 0.218,
    ring: ring * 2.42,
    ringLine: ring * 0.42,
    ball: ball * 2,
    ballEdge: 4,
  };
}

/** How far under the letters the middle of the highest stroke runs, in px. */
function liftOf(word: number, { stroke, ball }: Pick<DrawnSize, "stroke" | "ball">): number {
  return word * 0.25 + Math.max(stroke / 2 + 4, ball * 0.8);
}

interface TwoRowSpace {
  readonly width: number;
  readonly room: number;
  readonly largest: number;
  readonly meanings: MeaningsBelow | undefined;
}

function twoRows(
  syllables: readonly LineSyllable[],
  cut: number,
  { width, room, largest, meanings }: TwoRowSpace,
): FittedLine {
  const parts = [syllables.slice(0, cut), syllables.slice(cut)];
  const unused = parts.map((part) =>
    Math.max(0, Math.min(...part.map(({ tone }) => toneStrokeTop(tone))) - strokeOffset),
  );
  const sizesAt = (word: number) => {
    const { stroke, ball, ring } = lineSize(word);
    const drawn = { high: word * highInTwoRows, stroke, ball: ball / 2, ring: ring / 2.42 };
    const ringStart = toneStrokePoint(parts[0]?.[0]?.tone ?? "mid", 0).y - strokeOffset;
    const under = word * letterTail + ringClearance + (drawn.ring * 2.42) / 2;
    const most = ringStart + (liftOf(word, drawn) - under) / drawn.high;
    return unused.map((share, row) =>
      sized(word, drawn, row === 0 ? Math.max(0, Math.min(share, most)) : share),
    );
  };
  const widest = Math.max(...parts.map(lineWidth));
  const below = 2 * (meanings?.height ?? 0);
  const firstWords = spokenWords(parts[0] ?? []).length;
  const fits = (at: number) =>
    heightOf(sizesAt(at)) + below + at * 0.7 <= room &&
    (meanings === undefined ||
      parts.every((part, index) => {
        const widths = index === 0 ? meanings.widths : meanings.widths.slice(firstWords);
        return widthWithMeanings(part, at, { ...meanings, widths }) <= width;
      }));
  let word = Math.max(leastInWidth, Math.min(largest, Math.floor(width / widest)));
  while (word > leastInTwoRows && !fits(word)) word -= 1;
  const sizes = sizesAt(word);
  const gap = Math.round(
    Math.max(word * 0.7, Math.min(word * 1.1, room - heightOf(sizes) - below - 8)),
  );
  const rows = sizes.map((size, index) => ({
    from: index === 0 ? 0 : cut,
    to: index === 0 ? cut : syllables.length,
    size,
  }));
  return { rows, gap, height: heightOf(sizes) + below + gap };
}

/** How many syllables the first row holds when the second one starts with a sentence. */
function sentenceCut(
  syllables: readonly LineSyllable[],
  cut: number,
  sentences: readonly number[],
  word: number,
  { width, meanings }: TwoRowSpace,
): number | undefined {
  const said = spokenWords(syllables);
  const gap = lineWordGap * word;
  const words = said.map((one, index) =>
    Math.max(
      lineWidth(one) * word,
      (meanings?.widths[index] ?? 0) + Math.max(0, (meanings?.gap ?? 0) - gap),
    ),
  );
  const wordsBefore = (at: number) => spokenWords(syllables.slice(0, at)).length;
  const starts = sentenceRows({ words, gap }, [0, wordsBefore(cut)], sentences, width);
  return starts && said.slice(0, starts[1]).flat().length;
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
