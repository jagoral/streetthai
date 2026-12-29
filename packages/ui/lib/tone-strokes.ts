import type { Tone } from "./design-tokens.ts";

export type PhraseSizeName = keyof typeof phraseSizes;

/** One size a phrase is drawn at, in px. `phraseSizes` says what each length means. */
export interface PhraseSize {
  readonly word: number;
  readonly wordLineHeight: number;
  readonly high: number;
  readonly stroke: number;
  readonly rowHeight: number;
  readonly strokesTop: number;
  readonly wordsTop: number;
  readonly ring: number;
  readonly ringLine: number;
  readonly ball: number;
  readonly ballEdge: number;
}

/**
 * A point on a tone stroke. `x` runs from 0 at the start of the syllable to 1 at its end. `y` runs
 * down the phrase in units of `PhraseSize.high`, so it can leave the 0 to 1 range slightly.
 */
export interface ToneStrokePoint {
  readonly x: number;
  readonly y: number;
}

export type ToneStrokeCurve = readonly [
  start: ToneStrokePoint,
  bend: ToneStrokePoint,
  end: ToneStrokePoint,
];

/**
 * The sizes a phrase is drawn at, largest first, in px. `word` and `wordLineHeight` set the Sound
 * Spelling, `high` is the height between the highest and the lowest tone, and `stroke` is the stroke
 * width. A row is `rowHeight` tall and `y` 0 of its strokes lies `strokesTop` below the row's top. Every
 * word's line box starts `wordsTop` below the row's top, so the words stand on one baseline and only the
 * strokes rise and fall. The waiting ring is `ring` wide with a line of `ringLine`; the riding ball is
 * `ball` wide with an edge of `ballEdge` in the page colour around it.
 */
export const phraseSizes = {
  phrase: {
    word: 48,
    wordLineHeight: 62.4,
    high: 88,
    stroke: 14,
    rowHeight: 179.5,
    strokesTop: 73.8,
    wordsTop: -7.8,
    ring: 34,
    ringLine: 6,
    ball: 34,
    ballEdge: 4,
  },
  long: {
    word: 30,
    wordLineHeight: 39,
    high: 46,
    stroke: 10,
    rowHeight: 108,
    strokesTop: 50.3,
    wordsTop: -2.3,
    ring: 19.4,
    ringLine: 3.4,
    ball: 21,
    ballEdge: 2.5,
  },
  list: {
    word: 23,
    wordLineHeight: 29.9,
    high: 27,
    stroke: 8,
    rowHeight: 75,
    strokesTop: 41,
    wordsTop: 0,
    ring: 15.7,
    ringLine: 2.7,
    ball: 18,
    ballEdge: 1,
  },
} as const satisfies Readonly<Record<string, PhraseSize>>;

/** The size of a phrase with words of `word` px, between those of `phraseSizes`. */
export function phraseSizeAt(word: number): PhraseSize {
  const [larger, smaller] =
    word >= phraseSizes.long.word
      ? [phraseSizes.phrase, phraseSizes.long]
      : [phraseSizes.long, phraseSizes.list];
  const share = (word - smaller.word) / (larger.word - smaller.word);
  const at = (length: keyof PhraseSize) =>
    smaller[length] + (larger[length] - smaller[length]) * share;
  return {
    word,
    wordLineHeight: at("wordLineHeight"),
    high: at("high"),
    stroke: at("stroke"),
    rowHeight: at("rowHeight"),
    strokesTop: at("strokesTop"),
    wordsTop: at("wordsTop"),
    ring: at("ring"),
    ringLine: at("ringLine"),
    ball: at("ball"),
    ballEdge: at("ballEdge"),
  };
}

/**
 * The SVG path of a tone's stroke, in `ToneStrokePoint` units. With `progress` it stops at
 * `toneStrokePoint(tone, progress)`.
 */
export function toneStrokePath(tone: Tone, progress = 1): string {
  const { start, control } = strokes[tone];
  const { x, y } = toneStrokePoint(tone, progress);
  return `M0 ${start}Q${x / 2} ${start + (control - start) * progress} ${x} ${y}`;
}

/**
 * The point at `progress` along a tone's stroke, from 0 at its start to 1 at its end. Equal steps of
 * progress are equal steps of `x`.
 */
export function toneStrokePoint(tone: Tone, progress: number): ToneStrokePoint {
  const { start, control, end } = strokes[tone];
  const rest = 1 - progress;
  return {
    x: progress,
    y: rest * rest * start + 2 * rest * progress * control + progress * progress * end,
  };
}

/** The `y` of the highest point of a tone's stroke, where the voice is highest. */
export function toneStrokeTop(tone: Tone): number {
  const { start, control, end } = strokes[tone];
  const turn = (start - control) / (start - 2 * control + end);
  const turnsUp = control < Math.min(start, end);
  return turnsUp ? toneStrokePoint(tone, turn).y : Math.min(start, end);
}

/**
 * The three points that draw a tone's stroke as a quadratic curve: its start, the point it bends towards, and its end.
 * Between the curves of two tones lie the curves of a voice that turns one into the other.
 */
export function toneStrokeCurve(tone: Tone): ToneStrokeCurve {
  const { start, control, end } = strokes[tone];
  return [
    { x: 0, y: start },
    { x: 0.5, y: control },
    { x: 1, y: end },
  ];
}

/** The `y` of the lowest point of a tone's stroke, where the voice is lowest. */
export function toneStrokeBottom(tone: Tone): number {
  const { start, control, end } = strokes[tone];
  const turn = (start - control) / (start - 2 * control + end);
  const turnsDown = control > Math.max(start, end);
  return turnsDown ? toneStrokePoint(tone, turn).y : Math.max(start, end);
}

const strokes = {
  mid: { start: 0.52, control: 0.515, end: 0.53 },
  low: { start: 0.72, control: 0.93, end: 1.02 },
  falling: { start: 0.2, control: -0.41, end: 0.86 },
  high: { start: 0.38, control: 0.39, end: 0.04 },
  rising: { start: 0.78, control: 1.49, end: 0.24 },
} as const satisfies Record<Tone, { start: number; control: number; end: number }>;
