import { clamp, mix, passed, travelled } from "./numbers.ts";
import type { FilmWindow } from "./film-window.ts";
import type { Move } from "./times.ts";

export interface Camera {
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
}

export type Shot = Camera | ((time: number) => Camera);

export interface Aim {
  readonly x: number;
  readonly y: number;
  readonly left: number;
  readonly top: number;
  readonly zoom: number;
}

export type Room = Pick<FilmWindow, "width" | "height">;

export function aim({ width, height }: Room, { x, y, left, top, zoom }: Aim): Camera {
  return { x: x - (left - width / 2) / zoom, y: y - (top - height / 2) / zoom, zoom };
}

export interface Approach {
  readonly by: number;
  readonly left: number;
  readonly top: number;
}

export function closer(room: Room, shot: Shot, { by, left, top }: Approach): Camera {
  const { x, y, zoom } = standing(shot, 0);
  return aim(room, {
    x: x + ((left - 0.5) * room.width) / zoom,
    y: y + ((top - 0.5) * room.height) / zoom,
    left: left * room.width,
    top: top * room.height,
    zoom: zoom * by,
  });
}

export function standing(shot: Shot, time: number): Camera {
  return typeof shot === "function" ? shot(time) : shot;
}

export function between(from: Camera, to: Camera, share: number): Camera {
  const ratio = Math.log(to.zoom / from.zoom);
  const zoom = from.zoom * Math.exp(ratio * share);
  const inStep =
    Math.abs(ratio) < 0.02 ? share : (1 / zoom - 1 / from.zoom) / (1 / to.zoom - 1 / from.zoom);
  const way = mix(share, inStep, clamp(Math.abs(ratio) / 1.2));
  return { x: mix(from.x, to.x, way), y: mix(from.y, to.y, way), zoom };
}

export function cameraAt<Name extends string>(
  shots: Readonly<Record<Name, Shot>>,
  moves: readonly Move<Name>[],
  time: number,
): Camera {
  let last: Camera = { x: 0, y: 0, zoom: 1 };
  for (const { from, to, start, end } of moves) {
    if (time < start) return standing(shots[from], time);
    if (time <= end) {
      const share = travelled(passed(time, start, end));
      return between(standing(shots[from], time), standing(shots[to], time), share);
    }
    last = standing(shots[to], time);
  }
  return last;
}

export function seenAt({ width, height }: Room, camera: Camera) {
  return {
    left: (x: number) => (x - camera.x) * camera.zoom + width / 2,
    top: (y: number) => (y - camera.y) * camera.zoom + height / 2,
  };
}

export function worldAt({ width, height }: Room, camera: Camera) {
  return {
    x: (left: number) => (left - width / 2) / camera.zoom + camera.x,
    y: (top: number) => (top - height / 2) / camera.zoom + camera.y,
  };
}
