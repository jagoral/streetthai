import { worldAt } from "./camera.ts";
import { hillAt } from "./hill.ts";
import { mix, passed, travelled } from "./numbers.ts";
import type { Scenery } from "./scenery.ts";
import type { Pose } from "./tracks.ts";

export function sunAt({ room, times, shots }: Scenery, time: number): Pose | undefined {
  const { width, height, unit, isPhone, isLow, barHeight } = room;
  const { load, ride, driver, far, near } = times.moments;
  const dusk = passed(travelled(passed(time, far[1], near[0])), 0, 0.92);
  if (time <= load - 0.05 || dusk >= 1) return undefined;
  const radius = (isPhone ? 0.06 : 0.036) * width;
  const noon = ((56 + (isLow ? 60 : 90)) * unit) / height;
  const isShort = !isPhone && height < 540;
  const high = (Math.max(88 * unit, barHeight + 4) + radius) / height;
  const points: readonly WayPoint[] = isPhone
    ? [
        { at: load, x: 0.875, y: -0.08 },
        { at: ride[0], x: 0.875, y: noon },
        { at: ride[1], x: 0.875, y: noon },
        { at: driver[0], x: 0.905, y: 0.165 },
        { at: driver[1], x: 0.905, y: 0.175 },
        { at: far[0], x: 0.3, y: isLow ? 0.515 : 0.47 },
      ]
    : [
        { at: load - 0.05, x: 1.06, y: high * 0.8 },
        { at: ride[0], x: 0.9, y: high },
        { at: ride[1], x: 0.908, y: high },
        { at: driver[0], x: isShort ? 0.985 : 0.908, y: isShort ? 0.2 : high },
        { at: driver[1], x: isShort ? 0.985 : 0.908, y: isShort ? 0.2 : high },
        { at: far[0], x: 0.6, y: 0.33 },
      ];
  const setting = isPhone ? { from: 0.3, to: 0.17 } : { from: 0.6, to: 0.5 };
  const place = placeOnWay(points, time);
  const x = (time > far[0] ? mix(setting.from, setting.to, dusk) : place.x) * width;
  const hill = shots.hillAt(time);
  const down = () =>
    (hillAt(worldAt(room, hill).x(x)) - hill.y) * hill.zoom + height / 2 + radius * 1.25;
  const y = dusk > 0 ? mix(place.y * height, down(), dusk) : place.y * height;
  return { x, y, turn: 0, scale: radius / 50, opacity: 1 };
}

/** The clouds fill the sky of the ride and drift against the drive. */
export function cloudsAt({ room, times }: Scenery, time: number): Pose | undefined {
  const { width, height, unit } = room;
  const { load, ride } = times.moments;
  const opacity = passed(time, load, ride[0]) * (1 - passed(time, ride[1], ride[1] + 0.2));
  if (opacity <= 0) return undefined;
  const drift = 0.07 * (1 - 2 * passed(time, load, ride[1] + 0.2));
  return { x: (0.55 + drift) * width, y: 0.165 * height, turn: 0, scale: 0.92 * unit, opacity };
}

interface WayPoint {
  readonly at: number;
  readonly x: number;
  readonly y: number;
}

function placeOnWay(points: readonly WayPoint[], time: number): Pick<WayPoint, "x" | "y"> {
  const next = points.findIndex(({ at }) => at >= time);
  const to = points[next === -1 ? points.length - 1 : next] ?? { at: 0, x: 0, y: 0 };
  const from = next > 0 ? (points[next - 1] ?? to) : to;
  if (from === to) return to;
  const share = travelled(passed(time, from.at, to.at));
  return { x: mix(from.x, to.x, share), y: mix(from.y, to.y, share) };
}
