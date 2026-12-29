import { worldAt } from "../camera.ts";
import { find, findAll } from "../film-error.ts";
import type { Scene } from "../frame.ts";
import { hillAt } from "../hill.ts";
import { inkPerCent, written } from "../light.ts";
import { mix, passed, soft, travelled } from "../numbers.ts";
import { fade, placeWorld, see, setAttributeIfChanged } from "../placing.ts";
import type { Studio } from "../studio.ts";

export function createSky(studio: Studio): Scene {
  const { room, times, light, stage, world, wardrobe } = studio;
  const { near, door } = times.moments;
  const [street, hill] = [find(world, "#street-near"), find(world, "#street-hill")];
  const [day, night] = [find(world, "#street-day"), find(world, "#street-night")];
  const glow = find(world, "#street-night-house-glow");
  const moveSun = createSun(studio);
  const onGround = [
    ...findAll<HTMLElement>(stage, "#street-tone .handle"),
    find(world, "#street-road-line"),
  ];
  const dyeHouse = createDye(studio, findAll(day, ".in-ink"));
  const dyeDoor = createDye(studio, findAll(stage, "#street-door .start-ring"));
  return (frame) => {
    const { time, isStreetSeen, isHillSeen } = frame;
    see(street, isStreetSeen);
    see(hill, isHillSeen);
    if (isStreetSeen) placeWorld(street, room, frame.street);
    if (isHillSeen) placeWorld(hill, room, frame.hill);

    const sky = written(light.skyAt(time));
    wardrobe.style(stage, "background-color", sky);
    for (const part of onGround) wardrobe.style(part, "--ground", sky);
    wardrobe.toggle(world, "dark", time > door[0] - 0.22);
    moveSun(frame);

    const isNight = soft(passed(time, near[1] + 0.04, door[0] - 0.02));
    see(night, isNight > 0);
    see(day, isNight < 1);
    fade(night, isNight);
    if (isNight < 1) dyeHouse(time);
    if (time > near[1]) dyeDoor(time);
    fade(glow, passed(time, near[1] + 0.44, door[0]));
  };
}

function createDye(
  { light, wardrobe }: Studio,
  parts: readonly SVGElement[],
): (time: number) => void {
  let before: number | undefined;
  return (time) => {
    const hour = light.hourAt(time);
    const share = inkPerCent(hour);
    if (share === before) return;
    before = share;
    const colours = {
      "--n": `${share}%`,
      "--ink": written(light.inkAt(time)),
      "--pane": hour > 0.7 ? "#ffd98a" : "#a3b5d0",
    };
    for (const part of parts)
      for (const [name, colour] of Object.entries(colours)) wardrobe.style(part, name, colour);
  };
}

function createSun({ room, times, world }: Studio): Scene {
  const { width, height, unit, isPhone, isLow } = room;
  const { load, ride, driver, far, near } = times.moments;
  const sun = find(world, "#street-sun");
  const radius = (isPhone ? 0.075 : 0.036) * width;
  const noon = ((56 + (isLow ? 60 : 90)) * unit) / height;
  const high = (88 * unit + radius) / height;
  const wayAt = way(
    isPhone
      ? [
          { at: load, x: 0.86, y: -0.08 },
          { at: ride[0], x: 0.86, y: noon },
          { at: ride[1], x: 0.86, y: noon },
          { at: driver[0], x: 0.905, y: 0.165 },
          { at: driver[1], x: 0.905, y: 0.175 },
          { at: far[0], x: 0.3, y: isLow ? 0.515 : 0.47 },
        ]
      : [
          { at: load - 0.05, x: 1.06, y: high * 0.8 },
          { at: ride[0], x: 0.9, y: high },
          { at: ride[1], x: 0.908, y: high },
          { at: driver[1], x: 0.908, y: high },
          { at: far[0], x: 0.6, y: 0.33 },
        ],
  );
  const setting = isPhone ? { from: 0.3, to: 0.17 } : { from: 0.6, to: 0.5 };
  setAttributeIfChanged(sun, "r", radius.toFixed(1));
  return ({ time, hill }) => {
    const dusk = passed(travelled(passed(time, far[1], near[0])), 0, 0.92);
    const isUp = time > load - 0.05 && dusk < 1;
    see(sun, isUp);
    if (!isUp) return;
    const place = wayAt(time);
    const x = (time > far[0] ? mix(setting.from, setting.to, dusk) : place.x) * width;
    const down = () => {
      const top = hillAt(worldAt(room, hill).x(x));
      return (top - hill.y) * hill.zoom + height / 2 + radius * 1.25;
    };
    const y = dusk > 0 ? mix(place.y * height, down(), dusk) : place.y * height;
    setAttributeIfChanged(sun, "cx", x.toFixed(1));
    setAttributeIfChanged(sun, "cy", y.toFixed(1));
  };
}

interface WayPoint {
  readonly at: number;
  readonly x: number;
  readonly y: number;
}

function way(points: readonly WayPoint[]): (time: number) => Pick<WayPoint, "x" | "y"> {
  return (time) => {
    const next = points.findIndex(({ at }) => at >= time);
    const to = points[next === -1 ? points.length - 1 : next] ?? { at: 0, x: 0, y: 0 };
    const from = next > 0 ? (points[next - 1] ?? to) : to;
    if (from === to) return to;
    const share = travelled(passed(time, from.at, to.at));
    return { x: mix(from.x, to.x, share), y: mix(from.y, to.y, share) };
  };
}
