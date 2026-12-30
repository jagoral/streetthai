import type { Syllable } from "@streetthai/content";
import { soundWidth } from "@streetthai/ui";
import type { FilmWindow } from "./film-window.ts";
import { clamp, mix } from "./numbers.ts";
import { drawStroke, type DrawnStroke } from "./tone-stroke.ts";
import { roofOf, seatOnGround, vehicleLength, vehicleSize } from "./vehicle.ts";

export interface Road {
  readonly words: readonly RoadWord[];
  readonly strokes: readonly DrawnStroke[];
  readonly size: number;
  readonly steepness: number;
  readonly half: number;
  readonly base: number;
  readonly start: number;
  readonly end: number;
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
}

export const roadStart = 2050;
export const groundFrom = -6000;
export const groundTo = 18000;

const phoneVehicle = 62;
export const phoneEdge = 22;
const steepnessOfHills = 2.05;

export function phoneRoadZoom({ unit }: Pick<FilmWindow, "unit">): number {
  return (phoneVehicle * unit) / (vehicleLength * vehicleSize);
}

export function layRoad(syllables: readonly Syllable[], room: RoadRoom): Road {
  const size = room.isPhone ? sizeAcrossPhone(syllables, room) : 620;
  const half = 0.145 * size;
  const laid = layWords(syllables, {
    size,
    steepness: steepnessOfHills,
    isPhone: room.isPhone,
  });
  const ground = smoothGround(pointsOf(laid), half);
  const groundAt = (x: number) => heightAt(ground, x);
  return {
    words: laid.words,
    strokes: laid.strokes,
    size,
    steepness: steepnessOfHills,
    half,
    base: baseOver(laid, size, groundAt),
    start: roadStart,
    end: laid.end,
    edge: edgeOf(ground),
    groundAt,
  };
}

export type RoadRoom = Pick<FilmWindow, "width" | "unit" | "isPhone">;

function sizeAcrossPhone(syllables: readonly Syllable[], room: RoadRoom): number {
  const { end } = layWords(syllables, { size: 1, steepness: 1, isPhone: true });
  return (room.width - 2 * phoneEdge * room.unit) / phoneRoadZoom(room) / (end - roadStart);
}

const airUnderWords = 10;

function baseOver(
  { words, end }: LaidWords,
  size: number,
  groundAt: (x: number) => number,
): number {
  let roof = Number.POSITIVE_INFINITY;
  for (let x = roadStart; x <= end; x += 20)
    roof = Math.min(roof, roofOf(seatOnGround(groundAt, x)));
  const hangs = words.some(({ parts }) => parts.some(({ sound }) => /[gjpy]/.test(sound)));
  return roof - airUnderWords * vehicleSize - (hangs ? 0.235 : 0.03) * size;
}

interface WordRoom {
  readonly size: number;
  readonly steepness: number;
  readonly isPhone: boolean;
}

interface LaidWords {
  readonly words: readonly RoadWord[];
  readonly strokes: readonly DrawnStroke[];
  readonly end: number;
}

function layWords(
  syllables: readonly Syllable[],
  { size, steepness, isPhone }: WordRoom,
): LaidWords {
  const gaps = isPhone ? [0.46, 0.46, 0.16] : [0.62, 0.95, 1];
  const words: RoadWord[] = [];
  const strokes: DrawnStroke[] = [];
  let x = roadStart;
  let isOpen = false;
  for (const { soundSpelling: sound, tone, joinsNext } of syllables) {
    const width = soundWidth(sound) * size;
    // SHORTCUT: only a falling tone is longer than its word; measure the slope when another tone gets too steep
    const long = tone === "falling" ? width * (isPhone ? 1.6 : 1.9) : width;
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
