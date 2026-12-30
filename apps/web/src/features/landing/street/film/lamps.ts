import { seenAt, type Camera } from "./camera.ts";
import { copiesOf, find, findAll } from "./film-error.ts";
import type { FilmWindow } from "./film-window.ts";
import type { NightStreet } from "./night-street.ts";
import type { Wardrobe } from "./wardrobe.ts";

export interface Lamps {
  readonly count: number;
  readonly free: number;
  light(at: number): void;
  choose(at: number): void;
}

export interface LampsOptions {
  readonly page: HTMLElement;
  readonly room: FilmWindow;
  readonly night: NightStreet;
  readonly camera: Camera;
  readonly wardrobe: Wardrobe;
}

export function createLamps(options: LampsOptions): Lamps {
  const { page, wardrobe } = options;
  const lamps = findLamps(options);
  hangButtons(lamps, wardrobe);
  for (const button of findAll<HTMLElement>(page, ".bulb").slice(lamps.length))
    wardrobe.style(button, "display", "none");

  return {
    count: lamps.length,
    free: lamps.filter(({ isFree }) => isFree).length,
    light(at) {
      const lamp = lamps[at];
      if (lamp === undefined) return;
      for (const drawing of lamp.drawings) drawing.classList.add("is-lit");
      wardrobe.toggle(lamp.button, "is-lit", true);
    },
    choose(at) {
      for (const [index, { drawings }] of lamps.entries())
        for (const drawing of drawings) drawing.classList.toggle("is-chosen", index === at);
    },
  };
}

export function nightSeenAt(room: FilmWindow, night: NightStreet, camera: Camera) {
  const seen = seenAt(room, camera);
  return {
    left: (x: number) => seen.left((x - night.houseX) / night.unitsPerDayUnit),
    top: (y: number) => seen.top((y - night.houseY) / night.unitsPerDayUnit),
  };
}

interface Lamp {
  readonly drawings: readonly SVGElement[];
  readonly button: HTMLElement;
  readonly isFree: boolean;
  readonly place: LampPlace;
}

interface LampPlace {
  readonly left: number;
  readonly top: number;
  readonly radius: number;
}

function findLamps({ page, room, night, camera }: LampsOptions): readonly Lamp[] {
  const seen = nightSeenAt(room, night, camera);
  return findAll<HTMLElement>(page, ".bulb").flatMap((button, index) => {
    const drawings = copiesOf(page, `night-light-${index + 1}`);
    const [first] = drawings;
    if (first === undefined) return [];
    const bulb = find(first, "circle:nth-child(2)");
    const at = (name: string) => Number(bulb.getAttribute(name));
    const place = {
      left: seen.left(at("cx")),
      top: seen.top(at("cy")),
      radius: (at("r") * camera.zoom) / night.unitsPerDayUnit,
    };
    return [{ drawings, button, isFree: button.classList.contains("is-free"), place }];
  });
}

function hangButtons(lamps: readonly Lamp[], wardrobe: Wardrobe): void {
  const free = lamps.filter(({ isFree }) => isFree);
  const lowest = Math.max(...free.map(({ place }) => place.top));
  for (const [index, { button, place, isFree }] of lamps.entries()) {
    wardrobe.style(button, "left", `${place.left.toFixed(1)}px`);
    wardrobe.style(button, "top", `${place.top.toFixed(1)}px`);
    wardrobe.style(button, "--r", `${place.radius.toFixed(1)}px`);
    wardrobe.toggle(button, "is-lit", false);
    if (!isFree) continue;
    wardrobe.style(button, "--d", `${free.length - index}`);
    wardrobe.style(button, "--y0", `${(lowest - place.top).toFixed(1)}px`);
  }
}
