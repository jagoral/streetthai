import { mix, passed, travelled } from "./numbers.ts";
import { vehicleSize } from "./road.ts";
import type { Scenery } from "./scenery.ts";
import { cart, glassFoot, glassOnCounterX } from "./street-places.ts";
import type { Pose } from "./tracks.ts";

export interface Inside {
  readonly x: number;
  readonly y: number;
  readonly turn: number;
  readonly scale: number;
}

export function within(outer: Pose, inner: Inside): Pose {
  const angle = outer.turn / degree;
  const [cos, sin] = [Math.cos(angle) * outer.scale, Math.sin(angle) * outer.scale];
  return {
    x: outer.x + inner.x * cos - inner.y * sin,
    y: outer.y + inner.x * sin + inner.y * cos,
    turn: outer.turn + inner.turn,
    scale: outer.scale * inner.scale,
    opacity: outer.opacity,
  };
}

export function vehiclePose(scenery: Scenery, time: number): Pose {
  return within(cameraPose(scenery, time), { ...seatAt(scenery, time), scale: vehicleSize });
}

export function cupPose(scenery: Scenery, time: number): Pose {
  const { stall, load } = scenery.times.moments;
  const way = travelled(passed(time, stall[1] + 0.06, load));
  const fall = passed(way, 0.56, 1);
  const seat = seatAt(scenery, time);
  const [aside, up] = [9 * vehicleSize, -58 * vehicleSize];
  const [cos, sin] = [Math.cos(seat.turn / degree), Math.sin(seat.turn / degree)];
  const target = { x: seat.x + aside * cos - up * sin, y: seat.y + aside * sin + up * cos };
  const x =
    fall > 0 ? mix(edge, target.x, fall) : mix(glassOnCounterX, edge, Math.min(1, way / 0.56));
  const y =
    fall > 0 ? mix(cart.top, target.y, fall * fall) - Math.sin(Math.PI * fall) * 46 : cart.top;
  const foot = within(cameraPose(scenery, time), { x, y, turn: seat.turn * fall, scale: 1 });
  return within(foot, { x: -100, y: -glassFoot, turn: 0, scale: 1 });
}

const edge = 905;
const degree = 57.2958;

function seatAt({ shots, road }: Scenery, time: number): Omit<Inside, "scale"> {
  const x = shots.vehicleAt(time);
  const y = road.groundAt(x);
  const front = 90 * vehicleSize;
  return { x, y, turn: Math.atan2(road.groundAt(x + front) - y, front) * degree };
}

function cameraPose({ shots, room: { width, height } }: Scenery, time: number): Pose {
  const { x, y, zoom } = shots.streetAt(time);
  return {
    x: width / 2 - x * zoom,
    y: height / 2 - y * zoom,
    turn: 0,
    scale: zoom,
    opacity: 1,
  };
}
