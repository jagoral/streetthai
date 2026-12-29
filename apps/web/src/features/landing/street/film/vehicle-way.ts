import { seenAt, standing, worldAt, type Camera, type Shot } from "./camera.ts";
import type { FilmWindow } from "./film-window.ts";
import { mix, passed, soft } from "./numbers.ts";
import { vehicleSize, wordPlaces, type Road } from "./road.ts";
import { smoothPath } from "./smooth-path.ts";
import type { FilmTimes } from "./times.ts";

export interface Uphill {
  readonly isOn: boolean;
  readonly x: number;
  readonly y: number;
  readonly size: number;
}

export function wayAlongRoad(
  { isPhone }: FilmWindow,
  { moments: { load, ride, driver } }: FilmTimes,
  { words, start, stopAtPin, stopAfterPin }: Road,
): (time: number) => number {
  const word = wordPlaces(words);
  const arrival = [
    [2.42, -1300],
    [2.94, 1102],
    [load + 0.04, 1102],
  ] as const;
  const drive = smoothPath(
    isPhone
      ? [
          ...arrival,
          [ride[0], start - 470],
          [3.62, start - 440],
          [3.9, word(0).end - 200],
          [4.12, word(1).start + 40],
          [4.48, word(1).end - 330],
          [4.78, word(2).start - 40],
          [4.94, word(2).end - 260],
          [5.4, stopAtPin],
          [ride[1] + 0.03, stopAtPin],
          [driver[0] - 0.04, stopAfterPin],
        ]
      : [
          ...arrival,
          [load + 0.3, 1560],
          [ride[0], start + 130],
          [mix(...ride, 0.72), mix(start, stopAfterPin, 0.8)],
          [ride[1] - 0.22, stopAtPin],
          [ride[1] + 0.02, stopAtPin],
          [driver[0] - 0.04, stopAfterPin],
        ],
  );
  const away = isPhone ? 1100 : 2100;
  return (time) => drive(time) + passed(time, driver[1] + 0.05, driver[1] + 0.43) ** 1.6 * away;
}

export interface UphillPlan {
  readonly room: FilmWindow;
  readonly times: FilmTimes;
  readonly road: Road;
  readonly vehicleAt: (time: number) => number;
  readonly closest: Shot;
}

export function wayUphill({
  room,
  times,
  road,
  vehicleAt,
  closest,
}: UphillPlan): (time: number, hill: Camera) => Uphill {
  const { driver, far } = times.moments;
  const { isPhone, unit } = room;
  const leaves = driver[1] + 0.05;
  const camera = standing(closest, leaves);
  const place = vehicleAt(leaves);
  const seen = seenAt(room, camera);
  const from = { left: seen.left(place), top: seen.top(road.groundAt(place)) };
  const largest = camera.zoom * vehicleSize;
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
