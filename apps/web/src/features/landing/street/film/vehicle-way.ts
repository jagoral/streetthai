import { seenAt, standing, worldAt, type Camera, type Shot } from "./camera.ts";
import type { FilmWindow } from "./film-window.ts";
import { mix, passed, soft } from "./numbers.ts";
import type { RidePath } from "./ride-path.ts";
import type { Road } from "./road.ts";
import { smoothPath } from "./smooth-path.ts";
import type { FilmTimes } from "./times.ts";
import { seatOnGround, type Seat } from "./vehicle.ts";

export interface Uphill {
  readonly isOn: boolean;
  readonly x: number;
  readonly y: number;
  readonly size: number;
}

export function seatsOnTheWay(
  { moments: { load, ride } }: FilmTimes,
  road: Road,
  path: RidePath,
): (time: number) => Seat {
  const stop = path.seatAt(path.last);
  const arrives = smoothPath([
    [2.42, -1300],
    [2.94, 1102],
    [load + 0.04, 1102],
    [ride[0], path.first],
  ]);
  return (time) => {
    if (time <= ride[0]) return seatOnGround(road.groundAt, arrives(time));
    if (time < ride[1] - 0.02)
      return path.seatAt(mix(path.first, path.last, passed(time, ride[0], ride[1] - 0.02)));
    return stop;
  };
}

export interface UphillPlan {
  readonly room: FilmWindow;
  readonly times: FilmTimes;
  readonly seatAt: (time: number) => Seat;
  readonly closest: Shot;
}

export function wayUphill({
  room,
  times,
  seatAt,
  closest,
}: UphillPlan): (time: number, hill: Camera) => Uphill {
  const { driver, far } = times.moments;
  const { isPhone, unit } = room;
  const leaves = driver[1] + 0.05;
  const camera = standing(closest, leaves);
  const place = seatAt(leaves);
  const seen = seenAt(room, camera);
  const from = { left: seen.left(place.x), top: seen.top(place.y) };
  const largest = camera.zoom * place.size;
  return (time, hill) => {
    const share = passed(time, leaves, far[1] - 0.02);
    const way = mix(share, soft(share), 0.75);
    const onHill = seenAt(room, hill);
    const stays = Math.max(0, 1 - way / 0.42) ** 2;
    const size = Math.exp(
      mix(Math.log(largest), Math.log(0.95 * hill.zoom), Math.min(1, way * 1.12)),
    );
    const left = onHill.left(roadUpX(way)) + (from.left - onHill.left(roadUpX(0))) * stays;
    const top = onHill.top(roadUpY(way)) + (from.top - onHill.top(roadUpY(0))) * stays;
    const margin = 38 * size + 12 * unit * (1 - stays);
    const kept = isPhone
      ? (left + margin + Math.hypot(left - margin, 16 * unit * (1 - stays))) / 2
      : left;
    const world = worldAt(room, hill);
    return {
      isOn: time >= leaves && share < 1,
      x: world.x(kept),
      y: world.y(top),
      size: size / hill.zoom,
    };
  };
}

const roadUpX = smoothPath([
  [0, -1330],
  [0.2, -1170],
  [0.4, -930],
  [0.6, -644],
  [0.75, -460],
  [0.84, -335],
  [0.92, -255],
  [1, -30],
]);

const roadUpY = smoothPath([
  [0, 940],
  [0.2, 825],
  [0.4, 659],
  [0.6, 521],
  [0.75, 445],
  [0.84, 362],
  [0.92, 236],
  [1, 151],
]);
