import type { Point } from "./gecko-shapes.ts";
import { mix } from "./gecko-shapes.ts";

/** What hangs on his tail: the empty bag of the mango, and a day later the same bag with somebody in it. */
export type Trouble = "empty-bag" | "moth-in-bag";

/** One moment of his trouble. */
export interface TroubleNow {
  /** His drawing that lies under it. */
  readonly mood: "asks" | "asleep";
  /** How far the tail swings, from -1 to 1. */
  readonly sway: number;
  readonly nod: number;
  readonly look: Point;
  readonly lid: number;
  /** The near hand lies under his head while he sleeps, and stands on the wall while he is awake. */
  readonly handUp: number;
  /** In degrees, around the tail. */
  readonly bag: number;
  /** How far the moth has come out of the bag, from 0 to 1, and how wide its wings are. */
  readonly moth: number;
  readonly wings: number;
}

/** In ms. After that nothing moves any more. */
export const lengthOf: Readonly<Record<Trouble, number>> = {
  "empty-bag": 4200,
  "moth-in-bag": 5800,
};

/** The same moment always gives the same picture, so nobody has to remember what moved before. */
export function troubleAt(trouble: Trouble, ms: number): TroubleNow {
  return trouble === "empty-bag" ? onTheTail(ms) : movedIn(ms);
}

/** He looks at it, shakes it, and it is still there. */
function onTheTail(ms: number): TroubleNow {
  const back = along(ms, [200, 0], [420, 1], [1750, 1], [1950, 0]);
  return {
    ...awake,
    sway: along(ms, [800, 0], [960, -1.5], [1180, 1.3], [1400, -0.7], [1640, 0]),
    nod: along(ms, [200, 0], [500, 11], [1750, 11], [2050, 0]),
    look: [-6 * back, 3.5 * back],
    lid: blink(ms, 2250),
    bag: swing(ms, 830, 30) + swing(ms, 1080, -26),
  };
}

/** The bag rustles and wakes him. The moth looks out, they look at each other, and both go to sleep again. */
function movedIn(ms: number): TroubleNow {
  const isAwake = ms >= 900 && ms < 5300;
  const back = along(ms, [1350, 0], [1550, 1], [4000, 1], [4200, 0]);
  return {
    ...awake,
    mood: isAwake ? "asks" : "asleep",
    nod: along(
      ms,
      [900, 22],
      [1250, 2],
      [1350, 2],
      [1650, 12],
      [4000, 12],
      [4300, 0],
      [4800, 0],
      [5300, 22],
    ),
    look: [-6 * back, 3.5 * back],
    lid: along(ms, [940, 0.06], [1100, 1], [4700, 1], [4900, 0.06]) * blink(ms, 2600),
    handUp: along(ms, [900, 0], [1200, 1], [4900, 1], [5300, 0]),
    bag: swing(ms, 0, 9) + swing(ms, 520, -12) + swing(ms, 3650, 8),
    moth: along(ms, [1850, 0], [2150, 1], [3600, 1], [3800, 0]),
    wings: along(ms, [2950, 1], [3040, 0.5], [3160, 1], [3250, 0.5], [3400, 1]),
  };
}

const awake: TroubleNow = {
  mood: "asks",
  sway: 0,
  nod: 0,
  look: [0, 0],
  lid: 1,
  handUp: 1,
  bag: 0,
  moth: 0,
  wings: 1,
};

type Key = readonly [ms: number, value: number];

/** From one value to the next, slowly at both ends. */
function along(ms: number, first: Key, ...rest: readonly Key[]): number {
  let [from, value] = first;
  for (const [to, next] of rest) {
    if (ms <= from) return value;
    if (ms < to) {
      const k = (ms - from) / (to - from);
      return mix(value, next, k * k * (3 - 2 * k));
    }
    [from, value] = [to, next];
  }
  return value;
}

/** A push that dies away, in degrees. */
function swing(ms: number, from: number, size: number): number {
  const since = ms - from;
  return since <= 0 || since > 2500
    ? 0
    : size * Math.exp(-since / 480) * Math.sin((since / 620) * 2 * Math.PI);
}

function blink(ms: number, from: number): number {
  return along(ms, [from, 1], [from + 80, 0.06], [from + 150, 0.06], [from + 300, 1]);
}
