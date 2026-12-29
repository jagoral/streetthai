import { seenAt, type Camera } from "./camera.ts";
import { find, findAll } from "./film-error.ts";
import type { FilmWindow } from "./film-window.ts";
import type { NightStreet } from "./night-street.ts";
import { setTransform } from "./placing.ts";
import type { Shots } from "./shots.ts";
import { spring, swing, type Spring } from "./springs.ts";
import type { Wardrobe } from "./wardrobe.ts";

export interface Lamps {
  readonly count: number;
  readonly free: number;
  light(at: number, isLit: boolean): void;
  name(at: number | undefined): void;
  push(at: number, force: number): void;
  run(seconds: number): boolean;
  draw(): void;
}

export interface LampsOptions {
  readonly page: HTMLElement;
  readonly room: FilmWindow;
  readonly shots: Shots;
  readonly wardrobe: Wardrobe;
}

interface Lamp {
  readonly drawing: SVGElement;
  readonly button: HTMLElement;
  readonly isFree: boolean;
  readonly place: LampPlace;
  readonly swings: Spring;
  isLit: boolean;
}

interface LampPlace {
  readonly left: number;
  readonly top: number;
  readonly radius: number;
}

export function createLamps(options: LampsOptions): Lamps {
  const { page, room, wardrobe } = options;
  const lamps = findLamps(options);
  const { isPhone, width } = room;
  const free = lamps.filter(({ isFree }) => isFree).length;
  hangNames(lamps, room, wardrobe);
  for (const button of findAll<HTMLElement>(page, ".bulb").slice(lamps.length))
    wardrobe.style(button, "display", "none");

  function keepInside(button: HTMLElement): void {
    const name = find<HTMLElement>(button, "span");
    wardrobe.style(name, "transform", "");
    const { left, right } = name.getBoundingClientRect();
    const aside = Math.max(12 - left, 0) + Math.min(width - 12 - right, 0);
    if (aside !== 0) wardrobe.style(name, "transform", `translateX(${aside}px)`);
  }

  return {
    count: lamps.length,
    free,
    light(at, isLit) {
      const lamp = lamps[at];
      if (lamp === undefined || lamp.isLit === isLit) return;
      lamp.isLit = isLit;
      lamp.drawing.classList.toggle("is-lit", isLit);
      wardrobe.toggle(lamp.button, "is-lit", isLit);
      if (isLit) lamp.swings.speed += 40;
    },
    name(at) {
      for (const [index, { button }] of lamps.entries())
        wardrobe.toggle(button, "is-named", index === at);
      const lamp = at === undefined ? undefined : lamps[at];
      if (at === undefined || lamp === undefined) return;
      if (isPhone || !(lamp.isFree || hangsLast(at))) keepInside(lamp.button);
    },
    push(at, force) {
      const lamp = lamps[at];
      if (lamp !== undefined) lamp.swings.speed += force;
    },
    run: (seconds) => lamps.map(({ swings }) => swing(swings, seconds)).includes(true),
    draw() {
      const reach = isPhone ? 0.16 : 0.3;
      for (const { drawing, swings } of lamps)
        setTransform(drawing, `translate(0 ${(swings.at * reach).toFixed(2)})`);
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

export const lastLamp = 23;

const firstLampAtRightEdge = 21;

function hangsLast(at: number): boolean {
  return at >= firstLampAtRightEdge;
}

function findLamps({ page, room, shots }: LampsOptions): readonly Lamp[] {
  const { night, lights } = shots;
  const seen = nightSeenAt(room, night, lights);
  const drawings = findAll(page, "#street-night-lights .light");
  return findAll<HTMLElement>(page, ".bulb").flatMap((button, index) => {
    const drawing = drawings.find(({ id }) => id === `street-night-light-${index + 1}`);
    if (drawing === undefined) return [];
    const bulb = find(drawing, "circle:nth-child(2)");
    const at = (name: string) => Number(bulb.getAttribute(name));
    const place = {
      left: seen.left(at("cx")),
      top: seen.top(at("cy")),
      radius: (at("r") * lights.zoom) / night.unitsPerDayUnit,
    };
    const isFree = button.classList.contains("is-free");
    return [{ drawing, button, isFree, place, swings: spring(120, 5), isLit: false }];
  });
}

function hangNames(
  lamps: readonly Lamp[],
  { isPhone, unit }: FilmWindow,
  wardrobe: Wardrobe,
): void {
  const free = lamps.filter(({ isFree }) => isFree);
  const last = lamps.slice(firstLampAtRightEdge);
  for (const [index, { button, place, isFree }] of lamps.entries()) {
    const isLast = !isPhone && hangsLast(index);
    const before = lamps[index - 1]?.place.top ?? place.top;
    const after = lamps[index + 1]?.place.top;
    const climbs = isFree || after === undefined ? 0 : before - after;
    wardrobe.style(button, "left", `${place.left.toFixed(1)}px`);
    wardrobe.style(button, "top", `${place.top.toFixed(1)}px`);
    wardrobe.style(button, "--r", `${place.radius.toFixed(1)}px`);
    wardrobe.style(
      button,
      "--d",
      `${isLast ? index - firstLampAtRightEdge + 1 : free.length - index}`,
    );
    wardrobe.toggle(button, "is-lit", false);
    wardrobe.toggle(button, "hangs-left", isLast);
    wardrobe.toggle(button, "name-right", climbs > 24 * unit);
    const isBesidePost = index === 12 || (isPhone && index === lastLamp);
    wardrobe.toggle(button, "name-left", climbs < -24 * unit || isBesidePost);
  }
  for (const group of [free, last]) {
    const lowest = Math.max(...group.map(({ place }) => place.top));
    for (const { button, place } of group)
      wardrobe.style(button, "--y0", `${(lowest - place.top).toFixed(1)}px`);
  }
}
