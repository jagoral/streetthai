import { clamp, soft } from "./numbers.ts";
import type { DrawnStroke, VoiceTimes } from "./tone-stroke.ts";
import type { RidePath } from "./ride-path.ts";

export interface RideWay {
  readonly place: number;
  readonly hasArrived: boolean;
  pass(past: number): void;
  wait(): void;
  hear(seconds: number, times: VoiceTimes): void;
  rest(): void;
  run(seconds: number): boolean;
  settle(): void;
}

interface Trip {
  readonly length: number;
  readonly saidAt: number;
  placeAt(seconds: number): number;
  clock: number;
  heard: number | undefined;
}

export type Trips = (times: VoiceTimes) => Pick<Trip, "length" | "saidAt" | "placeAt">;

export function createRideWay(
  { first, last }: Pick<RidePath, "first" | "last">,
  trips: Trips,
): RideWay {
  let side: Side = "here";
  let near = 1;
  let stays = first;
  let trip: Trip | undefined;
  let place = first;
  let gap = 0;
  let [left, fading] = [0, 1];
  let hasArrived = false;

  function goal(): number {
    if (side === "before") return first;
    if (side === "after") return last;
    return trip === undefined ? stays : trip.placeAt(trip.clock);
  }

  function change(seconds: number, apply: () => void): void {
    apply();
    gap = place - goal();
    [left, fading] = [seconds, seconds];
  }

  function end(): void {
    trip = undefined;
    stays = last;
  }

  function advance(moving: Trip, seconds: number): void {
    const next = moving.clock + seconds;
    if (moving.heard === undefined) moving.clock = next;
    else {
      const drawn = next + (moving.heard - next) * Math.min(1, seconds * nearing);
      moving.clock = Math.max(
        moving.clock,
        clamp(drawn, moving.heard - mostApart, moving.heard + mostApart),
      );
    }
  }

  return {
    get place() {
      return place;
    },
    get hasArrived() {
      return hasArrived;
    },
    pass(past) {
      near = clamp(1 - Math.abs(past) / arrivesWithin);
      const next = past > stillHere ? "after" : past < -stillHere ? "before" : "here";
      if (next === side) return;
      change(next === "after" ? hurry : rollBack, () => {
        side = next;
        if (next !== "here") stays = next === "after" ? last : first;
      });
    },
    wait() {
      change(rollBack, () => {
        trip = undefined;
        stays = first;
      });
    },
    hear(seconds, times) {
      if (trip === undefined)
        change(join, () => {
          trip = { ...trips(times), clock: seconds, heard: seconds };
        });
      else trip.heard = seconds;
    },
    rest() {
      if (trip === undefined) return;
      if (trip.clock >= trip.saidAt - almostSaid) trip.heard = undefined;
      else
        change(rollBack, () => {
          trip = undefined;
          if (side === "here") stays = first;
        });
    },
    run(seconds) {
      if (trip !== undefined) {
        advance(trip, seconds);
        if (trip.heard === undefined && trip.clock >= trip.length) end();
      }
      left = Math.max(0, left - seconds);
      const before = place;
      place = goal() + gap * soft(Math.min(left / fading, near));
      const almost = first + (last - first) * almostThere;
      hasArrived = trip !== undefined && side === "here" && before < almost && place >= almost;
      return left > 0 || trip !== undefined;
    },
    settle() {
      if (trip !== undefined) stays = last;
      [left, gap] = [0, 0];
      place = trip === undefined || side !== "here" ? goal() : last;
    },
  };
}

type Side = "before" | "here" | "after";

const stillHere = 0.02;
const arrivesWithin = 0.42;
const hurry = 0.42;
const rollBack = 0.32;
const join = 0.28;
const nearing = 5;
const mostApart = 0.12;
const almostSaid = 0.12;
const almostThere = 0.985;

export function tripsAlong(path: RidePath, strokes: readonly DrawnStroke[]): Trips {
  return ({ starts, ends }) => {
    const saidAt = ends.at(-1) ?? 1;
    const points = strokes.flatMap(({ start, width }, index) => [
      { at: starts[index] ?? 0, place: path.placeAtVoice(start) },
      { at: ends[index] ?? 0, place: path.placeAtVoice(start + width) },
    ]);
    const roughAt = (seconds: number) => {
      if (seconds > saidAt) return path.placeAfterVoice(seconds - saidAt);
      return placeOn(points, seconds);
    };
    return {
      saidAt,
      length: saidAt + path.parking + reach,
      placeAt(seconds) {
        const around = [-1, -0.5, 0, 0.5, 1].map((share) => roughAt(seconds + share * reach));
        return around.reduce((sum, place) => sum + place, 0) / around.length;
      },
    };
  };
}

const reach = 0.08;

interface Point {
  readonly at: number;
  readonly place: number;
}

function placeOn(points: readonly Point[], seconds: number): number {
  const next = points.findIndex(({ at }) => at >= seconds);
  const to = points[next === -1 ? points.length - 1 : next];
  const from = next > 0 ? points[next - 1] : to;
  if (from === undefined || to === undefined) return 0;
  const share = to.at === from.at ? 1 : clamp((seconds - from.at) / (to.at - from.at));
  return from.place + (to.place - from.place) * share;
}
