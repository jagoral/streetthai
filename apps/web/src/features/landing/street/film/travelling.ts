import { mix, passed, travelled } from "./numbers.ts";
import type { Scenery } from "./scenery.ts";
import { cart, glassFoot, glassOnCounterX } from "./street-places.ts";
import type { Pose } from "./tracks.ts";
import { vehicleSize, type Seat } from "./vehicle.ts";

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

export function vehiclePose(scenery: Scenery, time: number, seat: Seat): Pose {
  return within(cameraPose(scenery, time), { ...seat, scale: seat.size });
}

export function rideInside(from: Pose, to: Pose): Inside {
  const angle = -from.turn / degree;
  const [cos, sin] = [Math.cos(angle) / from.scale, Math.sin(angle) / from.scale];
  const [across, down] = [to.x - from.x, to.y - from.y];
  return {
    x: across * cos - down * sin,
    y: across * sin + down * cos,
    turn: to.turn - from.turn,
    scale: to.scale / from.scale,
  };
}

export function cupPose(scenery: Scenery, time: number): Pose {
  const { stall, load } = scenery.times.moments;
  const way = travelled(passed(time, stall[1] + 0.06, load));
  const fall = passed(way, 0.56, 1);
  const seat = scenery.shots.seatAt(time);
  if (fall === 1) return cupInVehicle(vehiclePose(scenery, time, seat));
  const target = within({ ...seat, scale: seat.size, opacity: 1 }, { ...cupHolder, turn: 0 });
  const x =
    fall > 0 ? mix(edge, target.x, fall) : mix(glassOnCounterX, edge, Math.min(1, way / 0.56));
  const y =
    fall > 0 ? mix(cart.top, target.y, fall * fall) - Math.sin(Math.PI * fall) * 46 : cart.top;
  const foot = within(cameraPose(scenery, time), { x, y, turn: seat.turn * fall, scale: 1 });
  return within(foot, footOfCup);
}

export function cupInVehicle(vehicle: Pose): Pose {
  return within(within(vehicle, { ...cupHolder, turn: 0 }), footOfCup);
}

const cupHolder = { x: 9, y: -58, scale: 1 / vehicleSize };
const footOfCup: Inside = { x: -100, y: -glassFoot, turn: 0, scale: 1 };
const edge = 905;
const degree = 57.2958;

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
