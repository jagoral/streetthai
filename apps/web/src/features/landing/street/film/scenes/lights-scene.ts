import { find } from "../film-error.ts";
import type { Scene } from "../frame.ts";
import { lastLamp, type Lamps } from "../lamps.ts";
import { passed } from "../numbers.ts";
import { fade, open, pinOf, pinTransform, show } from "../placing.ts";
import type { Studio } from "../studio.ts";

export function createLightsScene(studio: Studio, lamps: Lamps): Scene {
  const { page, world, room, shots, times, wardrobe, isStill } = studio;
  const { isPhone } = room;
  const { near, door, lights } = times.moments;
  const scene = find<HTMLElement>(page, "#street-lights");
  const [title, names, hint, all] = [
    find<HTMLElement>(scene, "h2"),
    find<HTMLElement>(scene, "#street-free-names"),
    find<HTMLElement>(scene, "#street-light-hint"),
    find<HTMLElement>(scene, "#street-see-all"),
  ];
  const string = find(world, "#street-night-lights");
  const readsFrom = isPhone ? lights[0] + 0.3 : lights[1] - 0.3;
  const step = (lights[1] - lights[0] - 0.5) / 21;
  const litFrom = (at: number) => {
    if (isStill) return lights[0];
    if (at < lamps.free) return lights[0] - 0.08 + at * 0.09;
    return lights[0] + (isPhone ? 0.36 : 0.26) + (at - lamps.free) * step;
  };
  let isLastNamed = false;
  return ({ time, hill }) => {
    fade(string, passed(time, door[1] + 0.04, door[1] + 0.34));
    const isOn = time > lights[0] - 0.2 && time < lights[1] + 0.1;
    const pin = pinOf(room, shots.lights, hill);
    open(wardrobe, scene, isOn);
    wardrobe.style(scene, "transform", pinTransform(pin));
    const back = { x: -pin.x / pin.scale, y: -pin.y / pin.scale, scale: 1 / pin.scale };
    for (const part of [title, names, hint, all])
      wardrobe.style(part, "transform", isOn ? pinTransform(back) : "");
    show(wardrobe, title, isOn && time > lights[0] - 0.1);
    show(wardrobe, names, isOn && time > lights[0] - 0.04);
    for (const part of [hint, all]) show(wardrobe, part, isOn && (isStill || time > readsFrom));
    if (time > near[1])
      for (let at = 0; at < lamps.count; at++) lamps.light(at, time > litFrom(at));
    lamps.draw();

    const isLast = isPhone && isOn && time > lights[1] - 0.1;
    if (isLast !== isLastNamed) {
      isLastNamed = isLast;
      lamps.name(isLast ? lastLamp : undefined);
    }
    if (!isOn) lamps.name(undefined);
  };
}
