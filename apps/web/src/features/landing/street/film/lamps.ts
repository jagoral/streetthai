import { seenAt, worldAt, type Camera } from "./camera.ts";
import { copiesOf, find, findAll } from "./film-error.ts";
import type { FilmWindow } from "./film-window.ts";
import type { LightStop } from "./light-stops.ts";
import type { NightStreet } from "./night-street.ts";
import { mix } from "./numbers.ts";
import type { Wardrobe } from "./wardrobe.ts";

export interface Lamps {
  readonly count: number;
  readonly free: number;
  light(at: number): void;
  /** Lets a light shine at the stop where the visitor is. */
  choose(at: number, stop: LightStop): void;
  /** Shows which light a click would choose. */
  point(at: number | undefined): void;
}

export interface LampsOptions {
  readonly page: HTMLElement;
  readonly room: FilmWindow;
  readonly night: NightStreet;
  readonly wardrobe: Wardrobe;
  /** Where the pool of light begins, in pixels from the top. */
  readonly pool: number;
  /** From where to where the card reaches that the beam lights in a wide window, in pixels from the left. */
  readonly lit: readonly [from: number, to: number];
  cameraAt(stop: LightStop): Camera;
}

export function createLamps(options: LampsOptions): Lamps {
  const { page, room, pool, lit, wardrobe, cameraAt } = options;
  const lamps = findLamps(options);
  hangButtons(lamps, wardrobe);
  const mark = find<HTMLElement>(page, "#street-bulbs .free-mark");
  const name = find<HTMLElement>(page, "#street-bulbs .lamp-name");
  const words = findAll<HTMLElement>(
    page,
    "#street-lights > :is(h2, #street-light-hint, #street-see-all)",
  );
  markFree(mark, lamps, wardrobe);
  const beam = find<HTMLElement>(page, "#street-beam");
  const home = seenAt(room, cameraAt("lights"));
  let first: Lamp | undefined;
  let hasChosen = false;

  function aimBeam({ place }: Lamp, stop: LightStop): void {
    const [seen, world] = [seenAt(room, cameraAt(stop)), worldAt(room, cameraAt(stop))];
    const lampSeen = seen.left(worldAt(room, cameraAt("lights")).x(place.left));
    const middle = room.isPhone
      ? mix(lampSeen, room.width / 2, 0.55)
      : Math.min(Math.max(lampSeen, lit[0]), lit[1]);
    const wide = room.isPhone ? 0.27 * room.width : 130 * room.unit;
    const foot = home.top(world.y(pool + 0.45 * (room.height - pool)));
    const [from = 0, to = 0] = [-1, 1].map((side) => place.left + side * shining * place.radius);
    const [left = 0, right = 0] = [middle - wide, middle + wide].map((x) => home.left(world.x(x)));
    const box = { left: Math.min(from, left), right: Math.max(to, right) };
    const corners = [
      ...underLamp.map(([x, y]) => [
        place.left + x * shining * place.radius,
        place.top + y * shining * place.radius,
      ]),
      [right, foot],
      [left, foot],
    ].map(([x = 0, y = 0]) => `${(x - box.left).toFixed(1)}px ${(y - place.top).toFixed(1)}px`);
    wardrobe.style(beam, "left", `${box.left.toFixed(1)}px`);
    wardrobe.style(beam, "top", `${place.top.toFixed(1)}px`);
    wardrobe.style(beam, "width", `${(box.right - box.left).toFixed(1)}px`);
    wardrobe.style(beam, "height", `${(foot - place.top).toFixed(1)}px`);
    wardrobe.style(beam, "clip-path", `polygon(${corners.join(",")})`);
    wardrobe.style(
      beam,
      "transform-origin",
      `${(-box.left).toFixed(1)}px ${(-place.top).toFixed(1)}px`,
    );
  }
  /** Nobody chose the first light, so there the word over the free ones stays. Any other light takes its name. */
  function nameLamp(lamp: Lamp): void {
    const { place, isFree } = lamp;
    first ??= lamp;
    hasChosen ||= lamp !== first;
    if (room.isPhone) return;
    const [half, high] = [name.offsetWidth / 2, name.offsetHeight];
    const beside = mark.offsetLeft + mark.offsetWidth + Math.max(16, 14 * room.unit) + half;
    const [left, top] = [
      Math.max(place.left, isFree ? half + 8 : beside),
      place.top - glow * place.radius,
    ];
    const isOnWords = words.some(
      (one) =>
        left - half < one.offsetLeft + one.offsetWidth + 6 &&
        top - high < one.offsetTop + one.offsetHeight + 4,
    );
    wardrobe.toggle(mark, "is-out", isFree && hasChosen);
    wardrobe.style(name, "left", `${left.toFixed(1)}px`);
    wardrobe.style(name, "top", `${top.toFixed(1)}px`);
    wardrobe.toggle(name, "is-out", (isFree && !hasChosen) || isOnWords);
  }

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
    choose(at, stop) {
      const chosen = lamps[at];
      if (chosen !== undefined) {
        aimBeam(chosen, stop);
        nameLamp(chosen);
      }
      for (const [index, { drawings }] of lamps.entries())
        for (const drawing of drawings) drawing.classList.toggle("is-chosen", index === at);
    },
    point(at) {
      for (const [index, { drawings }] of lamps.entries())
        for (const drawing of drawings) drawing.classList.toggle("is-pointed", index === at);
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

function findLamps({ page, room, night, cameraAt }: LampsOptions): readonly Lamp[] {
  const camera = cameraAt("lights");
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

/** Where the lamps hang close, each button is only as wide as the way to the next one. */
function hangButtons(lamps: readonly Lamp[], wardrobe: Wardrobe): void {
  for (const [at, { button, place }] of lamps.entries()) {
    const beside = [lamps[at - 1], lamps[at + 1]].flatMap((other) =>
      other === undefined ? [] : [Math.abs(other.place.left - place.left)],
    );
    wardrobe.style(button, "max-width", `${Math.max(24, Math.min(...beside)).toFixed(1)}px`);
    wardrobe.style(button, "left", `${place.left.toFixed(1)}px`);
    wardrobe.style(button, "top", `${place.top.toFixed(1)}px`);
    wardrobe.toggle(button, "is-lit", false);
  }
}

function markFree(mark: HTMLElement, lamps: readonly Lamp[], wardrobe: Wardrobe): void {
  const free = lamps.filter(({ isFree }) => isFree).map(({ place }) => place);
  const [first, last] = [free[0], free.at(-1)];
  if (first === undefined || last === undefined) return;
  const highest = Math.min(...free.map(({ top, radius }) => top - glow * radius));
  wardrobe.style(mark, "left", `${(first.left - first.radius).toFixed(1)}px`);
  wardrobe.style(
    mark,
    "width",
    `${(last.left + last.radius - first.left + first.radius).toFixed(1)}px`,
  );
  wardrobe.style(mark, "top", `${highest.toFixed(1)}px`);
}

/** How far the glow of a lamp reaches, as a share of its bulb. */
export const glow = 3.4;
/** How much larger the lamp gets while it shines, as in `film.css`. */
const shining = 2;
const underLamp = [-90, -60, -30, 0, 30, 60, 90].map(
  (turn) => [Math.sin((turn * Math.PI) / 180), Math.cos((turn * Math.PI) / 180)] as const,
);
