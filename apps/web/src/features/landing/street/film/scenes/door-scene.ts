import { find, findAll } from "../film-error.ts";
import type { Scene } from "../frame.ts";
import { inkPerCent } from "../light.ts";
import { landing, mix, passed } from "../numbers.ts";
import {
  fade,
  open,
  pinOf,
  pinTransform,
  setAttributeIfChanged,
  setTransform,
  show,
} from "../placing.ts";
import type { Studio } from "../studio.ts";

export function createDoorScene(studio: Studio): Scene {
  const { page, room, shots, times, light, wardrobe, voice, world } = studio;
  const { near, door, lights } = times.moments;
  const scene = find<HTMLElement>(page, "#street-door");
  const [title, aside, swap] = ["h2", ".aside", "#street-swap"].map((part) => find(scene, part));
  const lines = findAll<HTMLElement>(scene, "li");
  const beat = (door[1] - door[0] - 0.22) / 2;
  const shoes = createShoes(studio);
  const doorLight = find(world, "#street-door-light");
  const highWall = room.isPhone ? find(world, "#street-high-wall") : undefined;
  return (frame) => {
    const { time, hill } = frame;
    shoes(frame);
    const night = inkPerCent(light.hourAt(time));
    setAttributeIfChanged(doorLight, "fill-opacity", (passed(night, 6, 84) * 0.5).toFixed(2));
    if (highWall !== undefined) {
      const comes = passed(time, door[0] - 0.24, door[0] - 0.06);
      fade(highWall, comes * (1 - passed(time, door[1] + 0.05, door[1] + 0.25)));
    }
    const isOpen = time >= near[1] && time <= lights[0];
    open(wardrobe, scene, isOpen);
    const pin = pinOf(room, shots.door, hill);
    wardrobe.style(scene, "transform", pinTransform(pin));
    const isThere = time < door[1] || pin.scale > (room.isPhone ? 0.93 : 0.8);
    const parts = [
      { part: title, from: door[0] - 0.05 },
      { part: aside, from: door[0] - 0.02 },
      { part: swap, from: door[0] + 0.02 + beat },
    ];
    for (const { part, from } of parts)
      if (part !== undefined) show(wardrobe, part, time > from && isThere);
    for (const [index, item] of lines.entries()) {
      const from = door[0] + 0.02 + index * beat;
      show(wardrobe, item, time >= from && isThere);
      const line = item.querySelector<HTMLElement>(shownAnswer);
      if (line === null) continue;
      const isSaid = isOpen && time >= from + 0.04;
      voice.rideAt(line, isSaid ? passed(time, from + 0.05, from + beat - 0.02) : 0);
    }
  };
}

export const shownAnswer = ".answers > .say:not(.is-out) .tone-line";

function createShoes({ world, times }: Studio): Scene {
  const { door } = times.moments;
  const shoes = find(world, "#street-night-your-shoes");
  return ({ time }) => {
    const share = passed(time, door[1] - 0.36, door[1] - 0.08);
    const up =
      share < 0.62
        ? mix(66, -14, landing(share / 0.62))
        : mix(-14, 0, ((share - 0.62) / 0.38) ** 2);
    const aside = mix(9, 0, landing(share));
    fade(shoes, share > 0 ? 1 : 0);
    setTransform(
      shoes,
      `translate(${aside.toFixed(2)} ${up.toFixed(2)}) rotate(${(12 * (1 - share)).toFixed(1)} 102 121.5)`,
    );
  };
}
