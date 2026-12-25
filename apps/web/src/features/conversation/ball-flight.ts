import type { Point } from "../../ride/ball-route.ts";

/** How long each kind of flight takes, in ms. */
export const flightTimes = { throw: 420, low: 280, back: 220, bend: 320 } as const;

/** The way of the ball from one place to another. */
export interface Flight {
  readonly ms: number;
  readonly at: (ms: number) => Point;
}

/**
 * `throw`: to the other speaker, in one parabola. `low`: the same speaker goes on. `back`: to the start or the
 * end of the same line. `bend`: to a new place out of a flight that did not end.
 */
export type FlightKind = keyof typeof flightTimes;

export interface FlightOptions {
  readonly from: Point;
  readonly to: Point;
  readonly kind: FlightKind;
  /** The speed that the ball has now, in px per ms. */
  readonly speed: Point;
  /** 1 for a usual throw, more for a higher one. */
  readonly lift?: number;
}

/** A flight that begins with the speed of the ball, so that nothing jumps when a tap changes its way. */
export function flightOf({ from, to, kind, speed, lift = 1 }: FlightOptions): Flight {
  const far = Math.hypot(to.x - from.x, to.y - from.y);
  const ms = far < nearby ? 1 : flightTimes[kind];
  const path = pathOf({ from, to, kind, lift: lift * Math.min(96, 30 + far * 0.3) });
  const isMoving = Math.hypot(speed.x, speed.y) > 0;
  const [start, next] = [path(0), path(1 / ms)];
  const extra = isMoving
    ? { x: (speed.x - (next.x - start.x)) * ms, y: (speed.y - (next.y - start.y)) * ms }
    : { x: 0, y: 0 };
  return {
    ms,
    at(time) {
      const share = Math.min(1, Math.max(0, time / ms));
      const { x, y } = path(share);
      const left = share * (1 - share) ** 2;
      return { x: x + extra.x * left, y: y + extra.y * left };
    },
  };
}

/** When a thrown ball passes a place, as a share of its way across. */
export function passes({ from, to }: Pick<FlightOptions, "from" | "to">, x: number): number {
  const across = to.x - from.x;
  if (Math.abs(across) < 40) return 0;
  return Math.min(1, Math.max(0, (x - from.x) / across));
}

const nearby = 4;
const lowLift = 12;

interface PathOptions {
  readonly from: Point;
  readonly to: Point;
  readonly kind: FlightKind;
  readonly lift: number;
}

/** The way of a ball that rests, over shares from 0 to 1. */
function pathOf({ from, to, kind, lift }: PathOptions): (share: number) => Point {
  const x = (share: number) => from.x + (to.x - from.x) * share;
  if (kind === "bend") {
    return (share) => {
      const eased = share * share * (3 - 2 * share);
      return { x: x(eased), y: from.y + (to.y - from.y) * eased };
    };
  }
  const top = Math.min(from.y, to.y) - (kind === "throw" ? lift : lowLift);
  const [up, down] = [Math.sqrt(from.y - top), Math.sqrt(to.y - top)];
  const peak = up / (up + down);
  return (share) => {
    const y =
      share <= peak
        ? top + (from.y - top) * (1 - share / peak) ** 2
        : top + (to.y - top) * ((share - peak) / (1 - peak)) ** 2;
    return { x: x(kind === "throw" ? share : share * share * (3 - 2 * share)), y };
  };
}
