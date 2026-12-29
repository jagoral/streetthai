import { find, findAll } from "../film-error.ts";
import type { Scene } from "../frame.ts";
import { landing, passed } from "../numbers.ts";
import { fade, open, setTransform, show, turn } from "../placing.ts";
import type { Studio } from "../studio.ts";

export function createEndScene(studio: Studio): Scene {
  const { page, room, times, wardrobe } = studio;
  const { end } = times.moments;
  const scene = find<HTMLElement>(page, "#street-end");
  const parts = findAll<HTMLElement>(scene, ":scope > *").map((part) => {
    if (part.classList.contains("at-home")) return { part, from: end + 0.1 };
    return { part, from: end - (room.isPhone && part.tagName !== "H2" ? 0.24 : 0.44) };
  });
  const comeHome = createArrivals(studio);
  return (frame) => {
    comeHome(frame);
    for (const { part, from } of parts) show(wardrobe, part, frame.time > from);
    open(wardrobe, scene, frame.time >= end - 0.6);
  };
}

function createArrivals({ world, room, times }: Studio): Scene {
  const { isPhone } = room;
  const { lights, end } = times.moments;
  const byNight = (name: string) => find(world, `#street-night-${name}`);
  const moon = byNight("moon");
  const stall = rolling(byNight("stall-light"));
  const vehicle = rolling(byNight("tuk-body"));
  const beams = [byNight("tuk-ground"), byNight("beam")];
  const wheels = [
    { wheel: byNight("wheel-back"), faster: 1 },
    { wheel: byNight("wheel-front"), faster: 1.2 },
  ];
  const glows = [
    { from: lights[1] + 0.6, parts: ["stall-light", "stall-ground", "stall-lamp"].map(byNight) },
    { from: lights[1], parts: ["tuk-light", "tuk-ground", "beam"].map(byNight) },
  ];
  const [stallWay, vehicleWay, wheelSize] = isPhone ? [190, 330, 13] : [460, 1180, 22.3];
  return ({ time }) => {
    const rises = 330 * (1 - landing(passed(time, lights[1] + 0.1, lights[1] + 0.44)));
    setTransform(moon, `translate(0 ${rises.toFixed(1)})`);
    stall(-stallWay * (1 - landing(passed(time, lights[1] + 0.3, lights[1] + 0.62))));
    for (const { from, parts } of glows)
      for (const part of parts) fade(part, passed(time, from, from + 0.1));
    const left = -vehicleWay * (1 - passed(time, lights[1] + 0.5, end + 0.08)) ** 1.7;
    vehicle(left);
    for (const beam of beams) setTransform(beam, `translate(${left.toFixed(1)} 0)`);
    for (const { wheel, faster } of wheels) turn(wheel, (left / wheelSize) * 57.3 * faster);
  };
}

function rolling(part: SVGElement): (left: number) => void {
  const group = part.parentElement ?? part;
  const home = group.getAttribute("data-home") ?? group.getAttribute("transform") ?? "";
  group.setAttribute("data-home", home);
  return (left) => setTransform(group, `translate(${left.toFixed(1)} 0) ${home}`);
}
