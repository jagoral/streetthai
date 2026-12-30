import { clamp, passed, soft } from "./numbers.ts";
import type { RidePath } from "./ride-path.ts";
import type { DrawnStroke, VoiceTimes } from "./tone-stroke.ts";

export interface RideWay {
  readonly place: number;
  readonly strength: number;
  readonly hasArrived: boolean;
  /** Tells how far the scroll has left the scene: 1 is the next one, -1 the one before. */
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

/**
 * Where the tuk-tuk is. The voice moves it. Whoever leaves in the middle of a trip sees it fade where it is
 * and stand at its goal before the camera goes there, because no way between the two is slow enough to look at.
 */
export function createRideWay(
  { first, last, straight }: Pick<RidePath, "first" | "last" | "straight">,
  trips: Trips,
): RideWay {
  let past = 0;
  let isGone = false;
  let stays = first;
  let trip: Trip | undefined;
  let own = first;
  let gap = 0;
  let joining = 0;
  let fade: Fade | undefined;
  let hasArrived = false;

  const onVoice = () => (trip === undefined ? stays : trip.placeAt(trip.clock));

  function fadeTo(place: number): void {
    trip = undefined;
    stays = place;
    [gap, joining] = [0, 0];
    if (own !== place) fade = { from: own, left: fadesIn };
    own = place;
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

  function seen(): Seen {
    const goal = past > 0 ? last : first;
    const away = Math.abs(past);
    if (away <= stillHere || own === goal)
      return fade === undefined ? { place: own, strength: 1 } : fading(fade, own);
    if (past > 0 && own >= straight)
      return { place: own + (goal - own) * soft(passed(away, stillHere, left)), strength: 1 };
    return away < hidden
      ? { place: own, strength: 1 - passed(away, stillHere, hidden) }
      : { place: goal, strength: passed(away, hidden, isBack) };
  }

  return {
    get place() {
      return seen().place;
    },
    get strength() {
      return seen().strength;
    },
    get hasArrived() {
      return hasArrived;
    },
    pass(next) {
      past = next;
      if (Math.abs(past) < left) return;
      isGone = true;
      trip = undefined;
      fade = undefined;
      stays = past > 0 ? last : first;
      own = stays;
    },
    wait() {
      isGone = false;
      fadeTo(first);
    },
    hear(seconds, times) {
      if (isGone) return;
      if (trip !== undefined) {
        trip.heard = seconds;
        return;
      }
      trip = { ...trips(times), clock: seconds, heard: seconds };
      [gap, joining] = [own - onVoice(), join];
    },
    rest() {
      if (trip === undefined) return;
      if (trip.clock >= trip.saidAt - almostSaid) trip.heard = undefined;
      else fadeTo(first);
    },
    run(seconds) {
      if (trip !== undefined) {
        advance(trip, seconds);
        if (trip.heard === undefined && trip.clock >= trip.length) {
          trip = undefined;
          stays = last;
        }
      }
      joining = Math.max(0, joining - seconds);
      if (fade !== undefined)
        fade = fade.left > seconds ? { ...fade, left: fade.left - seconds } : undefined;
      const before = own;
      own = onVoice() + gap * soft(joining / join);
      const almost = first + (last - first) * almostThere;
      hasArrived = trip !== undefined && past === 0 && before < almost && own >= almost;
      return joining > 0 || trip !== undefined || fade !== undefined;
    },
    settle() {
      own = trip === undefined ? stays : last;
      [gap, joining, fade] = [0, 0, undefined];
    },
  };
}

interface Fade {
  readonly from: number;
  readonly left: number;
}

interface Seen {
  readonly place: number;
  readonly strength: number;
}

function fading({ from, left: rest }: Fade, own: number): Seen {
  const share = 1 - rest / fadesIn;
  return share < 0.5
    ? { place: from, strength: 1 - 2 * share }
    : { place: own, strength: 2 * share - 1 };
}

const stillHere = 0.015;
const hidden = 0.055;
const isBack = 0.11;
const left = 0.2;
const fadesIn = 0.26;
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
