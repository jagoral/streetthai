import { worldAt, type Camera } from "./camera.ts";
import type { FilmWindow } from "./film-window.ts";
import { clamp, landing, mix, placeAlong } from "./numbers.ts";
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
  /** From here to `last` the ground is level. */
  readonly straight: number;
  readonly parking: number;
  readonly pin: PinPlace;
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
const parking = 0.62;

export function pathToPin(road: Road): RidePath {
  const first = road.start + 130;
  const whenSaid = road.end - middle;
  const last = road.end + backBumper * vehicleSize + 110;
  return {
    first,
    last,
    straight: last - 40,
    parking,
    pin: pinAhead(road, last, 9.4),
    placeAtVoice: (x) => mix(first, whenSaid, (x - road.start) / (road.end - road.start)),
    placeAfterVoice: (seconds) => mix(whenSaid, last, landing(clamp(seconds / parking))),
    seatAt: (place) => seatOnGround(road.groundAt, place),
  };
}

/** The way over two rows. The tuk-tuk leaves the first one on the right and comes into the second one on the left. */
export function pathOverRows(road: Road, room: FilmWindow, camera: Camera): RidePath {
  const { rows, strokes, start, end, groundAt } = road;
  const lower = rows.at(-1) ?? { start, end, aside: 0, down: 0 };
  const world = worldAt(room, camera);
  const air = 6 / camera.zoom;
  const first = world.x(6 * room.unit) + backBumper * vehicleSize;
  const out = world.x(room.width) + backBumper * vehicleSize + air;
  const comes = world.x(0) - frontBumper * vehicleSize - air - lower.aside;
  const skipped = comes - out;
  const whenSaid = end - middle - skipped;
  const onRoad = end + backBumper * vehicleSize + 14 * (room.unit / camera.zoom);
  const last = onRoad - skipped;
  const next = strokes.findIndex((stroke) => stroke.start > (rows[0]?.end ?? end));
  const [before, after] = [strokes[next - 1], strokes[next]];
  const leaves = (before?.start ?? start) - middle;
  const joins = after === undefined ? whenSaid : after.start + after.width - middle - skipped;
  const between = mix(leaves, joins, 0.42);
  const points = [
    { at: start, place: first },
    { at: before?.start ?? start, place: leaves },
    { at: before === undefined ? start : before.start + before.width, place: between },
    { at: after?.start ?? end, place: between },
    { at: after === undefined ? end : after.start + after.width, place: joins },
    { at: end, place: whenSaid },
  ];
  const pin = pinAhead(road, onRoad, 9.4);
  return {
    first,
    last,
    straight: last - 40,
    parking,
    pin: { ...pin, x: pin.x + lower.aside, y: pin.y + lower.down },
    placeAtVoice: (x) => placeAlong(points, x),
    placeAfterVoice: (seconds) => mix(whenSaid, last, landing(clamp(seconds / parking))),
    seatAt(place) {
      const rolled = place / vehicleSize;
      if (place <= out) return { ...seatOnGround(groundAt, place), rolled };
      const seat = seatOnGround(groundAt, place + skipped);
      return { ...seat, x: seat.x + lower.aside, y: seat.y + lower.down, rolled };
    },
  };
}

function pinAhead(road: Road, stop: number, size: number): PinPlace {
  const x = stop + frontBumper * vehicleSize + 15 * size + 70;
  return { x, y: road.groundAt(x) + 14, size };
}
