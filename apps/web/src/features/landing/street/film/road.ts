import type { Syllable } from "@streetthai/content";
import { soundWidth } from "@streetthai/ui";
import type { Box } from "./drawing.ts";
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
  /** The line of small words under the large ones. */
  readonly meanings: RoadMeanings;
  readonly start: number;
  readonly end: number;
  readonly edge: string;
  /** Where the ground ends, always beyond what the window shows. */
  readonly groundTo: number;
  readonly rows: readonly RoadRow[];
  groundAt(x: number): number;
}

export interface RoadMeanings {
  readonly size: number;
  readonly base: number;
}

/** A part of the road, and where it is seen. On a phone the second half lies under the first one. */
export interface RoadRow {
  readonly start: number;
  readonly end: number;
  readonly aside: number;
  readonly down: number;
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

export const phoneEdge = 22;
const phoneVehicle = 72;
const phoneWords = 39;
const phoneRows = 458;
const underRows = 26;

export function phoneRoadZoom(room: RoadRoom): number {
  return (phoneVehicle * phoneScale(room)) / (vehicleLength * vehicleSize);
}

export function overPhoneRoad({ barHeight, isLow, unit }: RoadRoom): number {
  return barHeight + ((isLow ? 122 : 164) + 48 + 12) * unit;
}

function phoneScale(room: RoadRoom): number {
  const high = room.height - overPhoneRoad(room) - underRows * room.unit;
  return Math.min(room.width / 390, high / phoneRows);
}

export function layRoad(syllables: readonly Syllable[], room: RoadRoom): Road {
  const { isPhone } = room;
  const size = isPhone ? (phoneWords * phoneScale(room)) / phoneRoadZoom(room) : 340;
  const steepness = isPhone ? 1.45 : 1.55;
  const half = 0.145 * size;
  const small = smallWords(room) * size;
  const breaksAfter = isPhone ? wordsInFirstRow : syllables.length;
  const rowLength = (1.3 * room.width) / phoneRoadZoom(room);
  const plan = { size, steepness, isPhone, breaksAfter, rowLength };
  const measured = (wider: number) => {
    const laid = layWords(syllables, { ...plan, wider });
    const groundTo = Math.max(leastGround, 100 * Math.ceil((laid.end + rowLength) / 100));
    const ground = smoothGround(pointsOf(laid, half, groundTo), half);
    const groundAt = (x: number) => heightAt(ground, x);
    return { laid, ground, groundTo, groundAt, base: baseOver(laid, { size, small, groundAt }) };
  };
  const narrow = measured(0);
  const spare = isPhone ? 0 : roomBesideRoad(room, narrow.laid.end - roadStart, size, narrow.base);
  const { laid, ground, groundTo, groundAt, base } =
    spare > size / 2 ? measured(spare / 3) : narrow;
  return {
    words: laid.words,
    strokes: laid.strokes,
    size,
    steepness,
    half,
    base,
    meanings: { size: small, base: base + hangOf(laid) * size + 0.82 * small },
    start: roadStart,
    end: laid.end,
    edge: edgeOf(ground),
    groundTo,
    rows: rowsOf(laid, { room, size, steepness, half, base }),
    groundAt,
  };
}

export function topOfRoadWords({ base, size }: Pick<Road, "base" | "size">): number {
  return base - 1.02 * size;
}

/** The last word of the road with its meaning, where it is seen. */
export function politeWordOf({ words, rows, base, size, meanings }: Road): Box {
  const [word, row] = [words.at(-1), rows.at(-1)];
  const middle = ((word?.start ?? 0) + (word?.end ?? 0)) / 2 + (row?.aside ?? 0);
  const top = base - 0.95 * size;
  return {
    x: middle - 5.5 * meanings.size,
    y: top + (row?.down ?? 0),
    width: 11 * meanings.size,
    height: meanings.base + 0.6 * meanings.size - top,
  };
}

export function buttonOverRoad(unit: number): number {
  return Math.max(66 * unit, 42);
}

/** The largest zoom at which the title, Play and the road stand one under the other. */
export function zoomUnderTitle(room: RoadRoom, road: Pick<Road, "base" | "size">): number {
  const { height, unit, barHeight } = room;
  const title = Math.max(0.105 * height, barHeight) + roomForTitle * unit;
  return (roadTop * height - title - buttonOverRoad(unit)) / -topOfRoadWords(road);
}

export const roadTop = 0.82;
export const afterRoad = 1101;
const roomForTitle = 154;

function roomBesideRoad(room: RoadRoom, length: number, size: number, base: number): number {
  const seen = (room.width - 160 * room.unit) / zoomUnderTitle(room, { base, size });
  return Math.min(seen - length - afterRoad, 0.9 * length);
}

export type RoadRoom = Pick<
  FilmWindow,
  "width" | "height" | "unit" | "isPhone" | "isLow" | "barHeight"
>;

interface RowSizes extends Pick<Road, "size" | "steepness" | "half" | "base"> {
  readonly room: RoadRoom;
}

/** The lowest place of the road, before it runs level to the pin. */
export function lowestGround({
  size,
  steepness,
  half,
}: Pick<Road, "size" | "steepness" | "half">): number {
  return 0.475 * steepness * size + half;
}

const wordsInFirstRow = 2;

function rowsOf(
  { words, end }: LaidWords,
  { room, size, steepness, half, base }: RowSizes,
): readonly RoadRow[] {
  if (!room.isPhone) return [{ start: roadStart, end, aside: 0, down: 0 }];
  const zoom = phoneRoadZoom(room);
  const pixel = room.unit / zoom;
  const lowest = lowestGround({ size, steepness, half });
  const row = lowest + 1.02 * size - base;
  const left = room.height - overPhoneRoad(room) - phoneRows * phoneScale(room);
  const spare = Math.max(0, left - underRows * room.unit) / zoom;
  const start = words[wordsInFirstRow]?.start ?? roadStart;
  return [
    { start: roadStart, end: words[wordsInFirstRow - 1]?.end ?? end, aside: 0, down: 0 },
    {
      start,
      end,
      aside: roadStart + 8 * pixel - start,
      down: row + 34 * pixel + Math.min(0.5 * spare, 40 * pixel),
    },
  ];
}

const airUnderWords = 8;

function baseOver(laid: LaidWords, { size, small, groundAt }: RoomOverRoad): number {
  let roof = Number.POSITIVE_INFINITY;
  for (const { start, width } of laid.strokes)
    for (let x = start; x <= start + width; x += 20)
      roof = Math.min(roof, roofOf(seatOnGround(groundAt, x)));
  return roof - airUnderWords * vehicleSize - 1.1 * small - hangOf(laid) * size;
}

interface RoomOverRoad {
  readonly size: number;
  readonly small: number;
  readonly groundAt: (x: number) => number;
}

function hangOf({ words }: Pick<LaidWords, "words">): number {
  const hangs = words.some(({ parts }) => parts.some(({ sound }) => /[gjpy]/.test(sound)));
  return hangs ? 0.25 : 0.08;
}

/** The size of a meaning as a share of the size of its word. */
function smallWords({ isPhone, height }: RoadRoom): number {
  if (isPhone) return 0.4;
  return height < 540 ? 0.34 : 0.26;
}

interface WordRoom {
  readonly size: number;
  readonly steepness: number;
  readonly isPhone: boolean;
  readonly breaksAfter: number;
  readonly rowLength: number;
  readonly wider: number;
}

interface LaidWords {
  readonly words: readonly RoadWord[];
  readonly strokes: readonly DrawnStroke[];
  readonly end: number;
}

function layWords(
  syllables: readonly Syllable[],
  { size, steepness, isPhone, breaksAfter, rowLength, wider }: WordRoom,
): LaidWords {
  const gaps = isPhone ? [1.5, 0, 1.5] : [0.8, 1, 1.25];
  const words: RoadWord[] = [];
  const strokes: DrawnStroke[] = [];
  let x = roadStart;
  let isOpen = false;
  for (const { soundSpelling: sound, tone, joinsNext } of syllables) {
    const width = soundWidth(sound) * size;
    // SHORTCUT: only a falling tone is longer than its word; measure the slope when another tone gets too steep
    const long = tone === "falling" ? width * 1.9 : width;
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
    if (isOpen) x += 0.36 * size;
    else if (words.length === breaksAfter) x += rowLength;
    else if (words.length <= gaps.length) x += (gaps[words.length - 1] ?? 0) * size + wider;
  }
  return { words, strokes, end: strokes.at(-1)?.pointAt(1).x ?? x };
}

function lowestOf({ pointAt }: DrawnStroke): number {
  return Math.max(...[0, 0.25, 0.5, 0.75, 1].map((share) => pointAt(share).y));
}

type GroundPoint = readonly [x: number, y: number];

function pointsOf(
  { strokes, end }: LaidWords,
  half: number,
  groundTo: number,
): readonly GroundPoint[] {
  const along = strokes.flatMap(({ pointAt }) =>
    Array.from({ length: 11 }, (_, step): GroundPoint => {
      const { x, y } = pointAt(step / 10);
      return [x, y];
    }),
  );
  const foot = (along.at(-1)?.[1] ?? 0) + 1.7 * half;
  return [
    [groundFrom, 0],
    [roadStart - 260, 0],
    ...along,
    [end + 1.2 * half, foot],
    [groundTo, foot],
  ];
}

const step = 10;
const leastGround = 18000;
const reach = 6;

function smoothGround(points: readonly GroundPoint[], half: number): readonly number[] {
  const rough: number[] = [];
  let at = 0;
  const groundTo = points.at(-1)?.[0] ?? groundFrom;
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
