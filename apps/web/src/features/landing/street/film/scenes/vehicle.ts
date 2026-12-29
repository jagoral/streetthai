import { glassRims } from "../../tea-glass.ts";
import { find, findAll } from "../film-error.ts";
import type { Scene } from "../frame.ts";
import { clamp, mix, passed, soft, travelled } from "../numbers.ts";
import { fade, see, setTransform, turn } from "../placing.ts";
import { vehicleSize } from "../road.ts";
import { cart, glassFoot, glassOnCounterX } from "../street-places.ts";
import type { Studio } from "../studio.ts";

export function createVehicle(studio: Studio): Scene {
  const { world, road, shots, times, springs, faces, isStill } = studio;
  const { driver } = times.moments;
  const [vehicle, body] = [find(world, "#street-vehicle"), find(world, "#street-tuk-body")];
  const wheels = [
    { wheel: find(world, "#street-wheel-back"), radius: 18 * vehicleSize },
    { wheel: find(world, "#street-wheel-front"), radius: 15 * vehicleSize },
  ];
  const ear = find(world, "#street-dog-ear");
  const flaps = findAll(world, "#street-tuk-fringe .flap");
  const drawGlass = createTravellingGlass(studio);
  const drawUphill = createUphill(studio);
  const speedOf = createSpeed();
  let isBack: boolean | undefined;
  return (frame) => {
    const { time, seconds } = frame;
    const x = shots.vehicleAt(time);
    const y = road.groundAt(x);
    const front = x + 90 * vehicleSize;
    const slope = Math.atan2(road.groundAt(front) - y, front - x);
    const { unitsPerSecond, acceleration } = isStill ? standing : speedOf(x, seconds, 0.35);
    springs.lean.to = clamp(-acceleration * 0.00045, -3.2, 3.2);
    springs.dogEar.to = clamp(unitsPerSecond * 0.022, -8, 58);
    const lean = springs.lean.at + (unitsPerSecond > 5 ? Math.sin(x * 0.012) * 0.25 : 0);

    see(vehicle, time > 2.28);
    setTransform(
      vehicle,
      `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${degrees(slope).toFixed(2)}) scale(${vehicleSize}) translate(-38 -145)`,
    );
    turn(body, lean, "38 127");
    for (const { wheel, radius } of wheels) turn(wheel, degrees(x / radius));
    turn(ear, springs.dogEar.at, "63 -81");
    for (const [index, flap] of flaps.entries()) {
      const flutter = Math.sin(x * 0.02 + index * 0.9) * clamp(unitsPerSecond / 900) * 4;
      turn(flap, springs.dogEar.at * 0.32 + flutter, flap.dataset["pivot"]);
    }

    const looksBack = time > driver[0] - 0.02 && time < driver[1] - 0.02;
    if (looksBack !== isBack) {
      if (isBack !== undefined && !isStill) springs.dogEar.speed += 160;
      isBack = looksBack;
      faces.lookBack("day", looksBack);
    }
    drawUphill(frame);
    drawGlass({ frame, seat: { x, y, turned: slope + lean / 57.3 } });
  };
}

interface Travel {
  readonly frame: Parameters<Scene>[0];
  readonly seat: Seat;
}

interface Seat {
  readonly x: number;
  readonly y: number;
  readonly turned: number;
}

function createTravellingGlass({ world, times, room, springs, tea, isStill }: Studio) {
  const { app, stall, load } = times.moments;
  const cup = find(world, "#street-cup");
  const speedOf = createSpeed();
  const edge = 905;
  return ({ frame: { time, seconds }, seat }: Travel): void => {
    if (room.isPhone) {
      const share = soft(passed(time, app[1] + 0.02, stall[0] - 0.1));
      tea.setRim(mix(glassRims.tall, glassRims.wide, share));
    }
    const way = travelled(passed(time, stall[1] + 0.06, load));
    const fall = passed(way, 0.56, 1);
    const [aside, up] = [9 * vehicleSize, -58 * vehicleSize];
    const [cos, sin] = [Math.cos(seat.turned), Math.sin(seat.turned)];
    const target = { x: seat.x + aside * cos - up * sin, y: seat.y + aside * sin + up * cos };
    const x =
      fall > 0 ? mix(edge, target.x, fall) : mix(glassOnCounterX, edge, Math.min(1, way / 0.56));
    const y =
      fall > 0 ? mix(cart.top, target.y, fall * fall) - Math.sin(Math.PI * fall) * 46 : cart.top;
    const { acceleration } = isStill ? standing : speedOf(x, seconds, 0.4);
    if (time >= 1.3) springs.tilt.to = clamp(acceleration * -0.000028, -0.16, 0.16);
    setTransform(
      cup,
      `translate(${x.toFixed(3)} ${y.toFixed(3)}) rotate(${(degrees(seat.turned) * fall).toFixed(2)}) translate(-100 ${-glassFoot})`,
    );
    tea.draw();
  };
}

function createUphill({ world, shots, times, isStill }: Studio): Scene {
  const { driver, far } = times.moments;
  const group = find(world, "#street-uphill");
  const [vehicle, cup] = [find(group, "#street-uphill-vehicle"), find(group, "#street-uphill-cup")];
  const near = [find(world, "#street-vehicle"), find(world, "#street-cup")];
  return ({ time, hill }) => {
    const { isOn, x, y, size } = shots.uphillAt(time, hill);
    see(group, isOn && !isStill);
    for (const part of near) fade(part, !isStill && time >= driver[1] + 0.05 ? 0 : 1);
    if (!isOn || isStill) return;
    const turned = -7 * Math.sin(Math.PI * passed(time, driver[1] + 0.1, far[0]));
    const [cos, sin] = [Math.cos(turned / 57.3), Math.sin(turned / 57.3)];
    const place = (left: number, top: number) =>
      `translate(${left.toFixed(2)} ${top.toFixed(2)}) rotate(${turned.toFixed(2)})`;
    setTransform(vehicle, `${place(x, y)} scale(${size.toFixed(5)}) translate(-38 -145)`);
    const [aside, up] = [9 * size, -58 * size];
    setTransform(
      cup,
      `${place(x + aside * cos - up * sin, y + aside * sin + up * cos)} scale(${(size / vehicleSize).toFixed(5)}) translate(-100 ${-glassFoot})`,
    );
  };
}

interface Moving {
  readonly unitsPerSecond: number;
  readonly acceleration: number;
}

const standing: Moving = { unitsPerSecond: 0, acceleration: 0 };

function createSpeed(): (x: number, seconds: number, share: number) => Moving {
  let before: number | undefined;
  let usual = 0;
  return (x, seconds, share) => {
    const unitsPerSecond = (x - (before ?? x)) / seconds;
    const acceleration = (unitsPerSecond - usual) / seconds;
    before = x;
    usual = mix(usual, unitsPerSecond, share);
    return { unitsPerSecond, acceleration };
  };
}

function degrees(turned: number): number {
  return turned * 57.2958;
}
