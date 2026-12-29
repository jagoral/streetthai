import { find, findAll } from "./film-error.ts";
import { nightSeenAt } from "./lamps.ts";
import { fade } from "./placing.ts";
import type { Studio } from "./studio.ts";

export function placeLinesAtHome({ page, room, shots, wardrobe }: Studio): void {
  const { width, height, isPhone } = room;
  const { night, end } = shots;
  const zoom = end.zoom / night.unitsPerDayUnit;
  const side = (width - night.width * zoom) / 2;
  for (const place of findAll<HTMLElement>(page, "#street-end .at-home")) {
    const id = find<HTMLElement>(place, ".tone-line").dataset["line"] ?? "";
    const spot = (isPhone ? tallPlaces : widePlaces)[id];
    if (spot === undefined) continue;
    const { isFromRight = false } = spot;
    const left = isFromRight
      ? width - side - spot.x * zoom - place.offsetWidth
      : side + spot.x * zoom;
    wardrobe.attribute(place, "data-line-at", id);
    wardrobe.style(place, "left", `${left.toFixed(1)}px`);
    wardrobe.style(place, "top", `${(height - (night.height - spot.y) * zoom).toFixed(1)}px`);
    wardrobe.toggle(place, "right", isFromRight);
  }
}

export function hideStarsBehindWords({ page, world, room, shots }: Studio): void {
  const { unit, isPhone } = room;
  const { night, end, lights, lastLight } = shots;
  const atEnd = nightSeenAt(room, night, end);
  const atLights = nightSeenAt(room, night, isPhone ? lastLight : lights);
  const title = boxOf(find<HTMLElement>(page, "#street-lights h2"));
  const hint = boxOf(find<HTMLElement>(page, "#street-light-hint"));
  const words = findAll<HTMLElement>(page, "#street-end h2, #street-end .end-words > *").map(boxOf);
  const isBehindEnd = (left: number, top: number) =>
    words.some(
      (box) =>
        left > box.left - 14 &&
        left < box.left + box.width + 14 &&
        top > box.top - 10 &&
        top < box.top + box.height + 10,
    );
  const isBehindTitle = (left: number, top: number) =>
    top > title.top - 60 * unit &&
    top < hint.top + 90 * unit &&
    (isPhone || left < title.left + title.width + 60 * unit);
  for (const star of findAll(world, "#street-night-stars circle")) {
    const [x, y] = [Number(star.getAttribute("cx")), Number(star.getAttribute("cy"))];
    const isHidden =
      isBehindEnd(atEnd.left(x), atEnd.top(y)) || isBehindTitle(atLights.left(x), atLights.top(y));
    fade(star, isHidden ? 0 : 1);
  }
}

interface Spot {
  readonly x: number;
  readonly y: number;
  readonly isFromRight?: boolean;
}

const widePlaces: Readonly<Record<string, Spot>> = {
  percent: { x: 402, y: 412 },
  ahead: { x: 1090, y: 290 },
  come: { x: 896, y: 237 },
};

const tallPlaces: Readonly<Record<string, Spot>> = {
  percent: { x: 15, y: 204 },
  ahead: { x: 14, y: 256, isFromRight: true },
  come: { x: 14, y: 170, isFromRight: true },
};

interface WordBox {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

function boxOf(element: HTMLElement): WordBox {
  const parent = element.offsetParent;
  const inside = parent instanceof HTMLElement && !parent.classList.contains("scene");
  const outer = inside ? boxOf(parent) : { left: 0, top: 0 };
  return {
    left: outer.left + element.offsetLeft,
    top: outer.top + element.offsetTop,
    width: element.offsetWidth,
    height: element.offsetHeight,
  };
}
