import type { Camera } from "./camera.ts";
import type { Scenery } from "./scenery.ts";
import { withWholeRide } from "./shots.ts";
import type { Springs } from "./springs.ts";

export interface Frame {
  readonly time: number;
  readonly seconds: number;
  readonly street: Camera;
  readonly hill: Camera;
  readonly isStreetSeen: boolean;
  readonly isHillSeen: boolean;
  readonly wholeRide: number;
}

export type Scene = (frame: Frame) => void;

export interface FrameAt {
  readonly time: number;
  readonly seconds: number;
  readonly isStill: boolean;
  readonly springs: Springs;
}

export function frameAt(
  { room, times, shots }: Scenery,
  { time, seconds, isStill, springs }: FrameAt,
): Frame {
  const { load, driver, far, ride } = times.moments;
  const isRide = room.isPhone && time > load && time < driver[0];
  const wholeRide = isRide ? (isStill ? springs.wholeRide.to : springs.wholeRide.at) : 0;
  return {
    time,
    seconds,
    street: withWholeRide(shots.streetAt(time), shots, wholeRide),
    hill: shots.hillAt(time),
    isStreetSeen: time < far[0] + 0.02,
    isHillSeen: time > ride[1],
    wholeRide,
  };
}
