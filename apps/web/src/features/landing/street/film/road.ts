import type { Syllable } from "@streetthai/content";
import { soundWidth } from "@streetthai/ui";
import { clamp, mix } from "./numbers.ts";
import { drawStroke, type DrawnStroke } from "./tone-stroke.ts";

export const vehicleSize = 4.2;

export interface Road {
  readonly words: readonly RoadWord[];
  readonly strokes: readonly DrawnStroke[];
  readonly size: number;
  readonly steepness: number;
  readonly half: number;
  readonly base: number;
  readonly start: number;
  readonly end: number;
  readonly pin: number;
  readonly stopAtPin: number;
  readonly stopAfterPin: number;
  readonly edge: string;
  groundAt(x: number): number;
}

export interface RoadWord {
  readonly parts: readonly RoadPart[];
  readonly start: number;
  readonly end: number;
  readonly low: number;
  readonly joint: number | undefined;
}

export interface RoadPart {
  readonly sound: string;
  readonly tone: Syllable["tone"];
  readonly x: number;
  readonly width: number;
  readonly lift: number;
}

export const roadStart = 2050;
export const groundFrom = -6000;
export const groundTo = 18000;

export function layRoad(syllables: readonly Syllable[], isPhone: boolean): Road {
  const size = isPhone ? 460 : 620;
  const steepness = isPhone ? 2 : 2.05;
  const half = 0.145 * size;
  const base = -(0.525 * steepness + 0.462) * size;
  const laid = layWords(syllables, { size, steepness, isPhone });
  const ground = smoothGround(pointsOf(laid), half);
  const groundAt = (x: number) => heightAt(ground, x);
  const pin = laid.end + (isPhone ? 690 : 640);
  return {
    words: laid.words.map((word) => withLifts(word, { base, size, groundAt })),
    strokes: laid.strokes,
    size,
    steepness,
    half,
    base,
    start: roadStart,
    end: laid.end,
    pin,
    stopAtPin: pin - 500,
    stopAfterPin: pin + 215,
    edge: edgeOf(ground),
    groundAt,
  };
}

export function wordPlaces(
  words: readonly RoadWord[],
): (index: number) => Pick<RoadWord, "start" | "end"> {
  return (index) => words[index] ?? words.at(-1) ?? { start: 0, end: 0 };
}

interface WordRoom {
  readonly size: number;
  readonly steepness: number;
  readonly isPhone: boolean;
}

interface LaidWord extends Omit<RoadWord, "parts"> {
  readonly parts: readonly Omit<RoadPart, "lift">[];
}

interface LaidWords {
  readonly words: readonly LaidWord[];
  readonly strokes: readonly DrawnStroke[];
  readonly end: number;
}

function layWords(
  syllables: readonly Syllable[],
  { size, steepness, isPhone }: WordRoom,
): LaidWords {
  const gaps = isPhone ? [1.5, 1.75, 1.85] : [0.62, 0.95, 1];
  const words: LaidWord[] = [];
  const strokes: DrawnStroke[] = [];
  let x = roadStart;
  let isOpen = false;
  for (const { soundSpelling: sound, tone, joinsNext } of syllables) {
    const width = soundWidth(sound) * size;
    // SHORTCUT: only a falling tone is longer than its word; measure the slope when another tone gets too steep
    const long = tone === "falling" ? width * (isPhone ? 2 : 1.9) : width;
    const start = x + (long - width) / 2;
    const stroke = drawStroke(tone, {
      x,
      top: -0.525 * steepness * size,
      width: long,
      height: steepness * size,
    });
    strokes.push(stroke);
    x += long;
    const open = isOpen ? words.pop() : undefined;
    words.push({
      parts: [...(open?.parts ?? []), { sound, tone, x: start, width }],
      start: open?.start ?? start,
      end: x - (long - width) / 2,
      low: Math.max(open?.low ?? Number.NEGATIVE_INFINITY, lowestOf(stroke)),
      joint: joinsNext === true ? x + 0.07 * size : open?.joint,
    });
    isOpen = joinsNext === true;
    x += (isOpen ? 0.36 : (gaps[words.length - 1] ?? 0)) * size;
  }
  return { words, strokes, end: x };
}

function lowestOf({ pointAt }: DrawnStroke): number {
  return Math.max(...[0, 0.25, 0.5, 0.75, 1].map((share) => pointAt(share).y));
}

type GroundPoint = readonly [x: number, y: number];

function pointsOf({ strokes, end }: LaidWords): readonly GroundPoint[] {
  const along = strokes.flatMap(({ pointAt }) =>
    Array.from({ length: 11 }, (_, step): GroundPoint => {
      const { x, y } = pointAt(step / 10);
      return [x, y];
    }),
  );
  const last = along.at(-1)?.[1] ?? 0;
  return [[groundFrom, 0], [roadStart - 260, 0], ...along, [end + 60, last], [groundTo, last]];
}

const step = 10;
const reach = 6;

function smoothGround(points: readonly GroundPoint[], half: number): readonly number[] {
  const rough: number[] = [];
  let at = 0;
  for (let x = groundFrom; x <= groundTo; x += step) {
    while (at < points.length - 2 && (points[at + 1]?.[0] ?? groundTo) < x) at++;
    const [fromX, fromY] = points[at] ?? [groundFrom, 0];
    const [toX, toY] = points[at + 1] ?? [groundTo, 0];
    const share = clamp((x - fromX) / (toX - fromX || 1));
    const isGap = toX - fromX > 120;
    rough.push(mix(fromY, toY, isGap ? (1 - Math.cos(Math.PI * share)) / 2 : share));
  }
  return rough.map((_, index) => {
    const around = rough.slice(Math.max(0, index - reach), index + reach + 1);
    return around.reduce((sum, height) => sum + height, 0) / around.length - half;
  });
}

function heightAt(ground: readonly number[], x: number): number {
  const place = clamp((x - groundFrom) / step, 0, ground.length - 1);
  const before = Math.floor(place);
  const height = ground[before] ?? 0;
  return mix(height, ground[before + 1] ?? height, place - before);
}

function edgeOf(ground: readonly number[]): string {
  return ground
    .map((height, index) => `${groundFrom + index * step} ${height.toFixed(1)}`)
    .filter((_, index) => index % 2 === 0)
    .join("L");
}

interface LiftRoom {
  readonly base: number;
  readonly size: number;
  readonly groundAt: (x: number) => number;
}

function withLifts(word: LaidWord, { base, size, groundAt }: LiftRoom): RoadWord {
  const parts = word.parts.map((part) => {
    let top = Number.POSITIVE_INFINITY;
    for (let x = part.x - 60; x <= part.x + part.width + 60; x += 20)
      top = Math.min(top, groundAt(x));
    const hangs = (/[gjpy]/.test(part.sound) ? 0.235 : 0.03) * size;
    return { ...part, lift: Math.max(0, base + hangs - (top - 125 * vehicleSize - 15)) };
  });
  return { ...word, parts };
}
