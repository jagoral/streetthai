import { seenAt, worldAt, type Camera } from "./camera.ts";
import type { FilmWindow } from "./film-window.ts";
import { clamp, landing, mix } from "./numbers.ts";
import type { Road } from "./road.ts";
import {
  backBumper,
  frontBumper,
  seatOnGround,
  vehicleSize,
  wheelBase,
  type Seat,
} from "./vehicle.ts";

export interface RidePath {
  readonly first: number;
  readonly last: number;
  /** From here to `last` the ground is level and the tuk-tuk has its last size. */
  readonly straight: number;
  readonly parking: number;
  readonly pin: PinPlace;
  readonly nearGround: number | undefined;
  placeAtVoice(x: number): number;
  placeAfterVoice(seconds: number): number;
  seatAt(place: number): Seat;
}

export interface PinPlace {
  readonly x: number;
  readonly y: number;
  readonly size: number;
}

const middle = (wheelBase / 2) * vehicleSize;

export function pathToPin(road: Road): RidePath {
  const first = road.start + 130;
  const last = road.end + 150;
  const pinX = last + 570;
  const whenSaid = road.end - middle;
  return {
    first,
    last,
    straight: last - 40,
    parking: 0.5,
    pin: { x: pinX, y: road.groundAt(pinX) + 14, size: 6.2 },
    nearGround: undefined,
    placeAtVoice: (x) => mix(first, whenSaid, (x - road.start) / (road.end - road.start)),
    placeAfterVoice: (seconds) => mix(whenSaid, last, landing(clamp(seconds / 0.5))),
    seatAt: (place) => seatOnGround(road.groundAt, place),
  };
}

export const nearSize = 2.9 * vehicleSize;

const leavesIn = 0.2;
const comesIn = 0.85;

export function pathToNearPin(road: Road, room: FilmWindow, camera: Camera): RidePath {
  const { width, height, unit, isLow } = room;
  const [world, seen] = [worldAt(room, camera), seenAt(room, camera)];
  const px = 1 / camera.zoom;
  const first = world.x(6 * unit) + backBumper * vehicleSize;
  const whenSaid = Math.min(road.end, world.x(width - 14 * unit)) - middle;
  const out = world.x(width) + backBumper * vehicleSize + 10 * px;
  const nearGround = world.y(Math.max(height * (isLow ? 0.9 : 0.885), seen.top(road.base) + 1));
  const from = world.x(0) - frontBumper * nearSize - 10 * px;
  const stop = world.x(width * 0.44) - middle * (nearSize / vehicleSize);
  const pinX = stop + 146 * nearSize;
  const near = stop - from;
  return {
    first,
    last: out + near,
    straight: out,
    parking: leavesIn + comesIn,
    pin: { x: pinX, y: nearGround + 4 * px, size: (6.2 * nearSize) / vehicleSize },
    nearGround,
    placeAtVoice: (x) => mix(first, whenSaid, (x - road.start) / (road.end - road.start)),
    placeAfterVoice: (seconds) =>
      seconds < leavesIn
        ? mix(whenSaid, out, seconds / leavesIn)
        : out + near * landing(clamp((seconds - leavesIn) / comesIn)),
    seatAt(place) {
      if (place <= out) return seatOnGround(road.groundAt, place);
      const x = from + place - out;
      return {
        x,
        y: nearGround,
        turn: 0,
        size: nearSize,
        rolled: out / vehicleSize + (place - out) / nearSize,
      };
    },
  };
}
