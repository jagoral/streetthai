import { seenAt } from "./camera.ts";
import { copiesOf, find, findAll } from "./film-error.ts";
import { nightSeenAt } from "./lamps.ts";
import type { Box } from "./drawing.ts";
import { appTargets } from "./pictures/app-picture.ts";
import { fade, setTransform } from "./placing.ts";
import { cart } from "./street-places.ts";
import { buttonOverRoad, topOfRoadWords } from "./street-shots.ts";
import { restingCamera, type Studio } from "./studio.ts";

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
    const line = find<HTMLElement>(place, ".tone-line");
    const wanted = left + line.offsetLeft;
    const most = width - line.offsetWidth - edgeOfWords;
    const inside = Math.max(edgeOfWords, Math.min(wanted, most));
    wardrobe.style(line, "--inside", `${(inside - wanted).toFixed(1)}px`);
  }
}

export function placeButtonsOnApp({ page, room, shots, wardrobe }: Studio): void {
  const [, { x, y, scale }] = shots.app;
  const topOf = (target: Box) => y + (target.y - 422) * scale;
  const isSeen = (target: Box) =>
    !room.isPhone || topOf(target) + target.height * scale <= room.height;
  const { phrase, order, sure, percent } = appTargets;
  const isPlaySeen = isSeen(order);
  const targets = { order: isPlaySeen ? order : phrase, sure, percent };
  for (const [part, target] of Object.entries(targets)) {
    const button = find<HTMLElement>(page, `#street-app [data-part="${part}"]`);
    wardrobe.toggle(button, "has-disc", part === "order" && !isPlaySeen);
    wardrobe.style(button, "display", target === phrase || isSeen(target) ? "" : "none");
    wardrobe.style(button, "left", `${(x + (target.x - 195) * scale).toFixed(1)}px`);
    wardrobe.style(button, "top", `${topOf(target).toFixed(1)}px`);
    wardrobe.style(button, "width", `${(target.width * scale).toFixed(1)}px`);
    wardrobe.style(button, "height", `${(target.height * scale).toFixed(1)}px`);
  }
}

export function placeWordsOnStreet(studio: Studio): void {
  const { page, room, road, wardrobe } = studio;
  const atStall = restingCamera(studio, "stall", "street");
  const seen = seenAt(room, atStall);
  const title = find<HTMLElement>(page, "#street-stall h2");
  wardrobe.style(title, "left", `${seen.left(72)}px`);
  wardrobe.style(title, "top", `${seen.top(cart.top + 170)}px`);
  wardrobe.style(title, "font-size", `${(room.isPhone ? 67 : 62) * atStall.zoom}px`);
  if (room.isPhone) return;
  const ride = seenAt(room, restingCamera(studio, "ride", "street"));
  const button = find<HTMLElement>(page, "#street-road");
  wardrobe.style(button, "left", `${ride.left(road.start).toFixed(1)}px`);
  const overWords = ride.top(topOfRoadWords(road)) - buttonOverRoad(room.unit);
  wardrobe.style(button, "top", `${overWords.toFixed(1)}px`);
}

export function placeTopic(studio: Studio): void {
  const { page, room, shots, wardrobe } = studio;
  const topic = find<HTMLElement>(page, "#street-topic");
  const { night } = shots;
  const camera = restingCamera(studio, "lights", "hill");
  const seen = nightSeenAt(room, night, camera);
  wardrobe.style(topic, "--n", `${(camera.zoom / night.unitsPerDayUnit).toFixed(3)}px`);
  wardrobe.style(topic, "--wall-x", `${seen.left(middleOfWall).toFixed(1)}px`);
  wardrobe.style(topic, "--door-top", `${seen.top(topOfDoor).toFixed(1)}px`);
  wardrobe.style(topic, "--pool", `${(room.height * 0.594).toFixed(1)}px`);
}

export function fitTopicLine({ page, room, wardrobe }: Studio): void {
  const card = page.querySelector<HTMLElement>("#street-topic .topic-card:not(.is-out)");
  if (card === null) return;
  const onWall = Number.parseFloat(getComputedStyle(card).getPropertyValue("--n"));
  for (const { part, share, wall } of partsOfTopic) {
    const line = card.querySelector<HTMLElement>(part);
    if (line === null) continue;
    const most = room.isPhone ? card.clientWidth : wall * onWall;
    let fit = 1;
    wardrobe.style(card, share, "1");
    for (let step = 0; step < 3 && line.offsetWidth > most; step++) {
      fit = (fit * most) / line.offsetWidth - 0.005;
      wardrobe.style(card, share, fit.toFixed(3));
    }
  }
}

interface PartOfTopic {
  readonly part: string;
  readonly share: string;
  /** The widest it may be on the wall between the lamps, in units of the night street. */
  readonly wall: number;
}

const partsOfTopic: readonly PartOfTopic[] = [
  { part: ".tone-line", share: "--fit", wall: 216 },
  { part: ".english", share: "--fit-english", wall: 168 },
];

export function hangMoonBesideTitle(studio: Studio): void {
  const { page, stage, room, shots } = studio;
  if (!room.isPhone) return;
  const seen = nightSeenAt(room, shots.night, restingCamera(studio, "last-light", "hill"));
  const title = boxOf(find<HTMLElement>(page, "#street-lights h2"));
  const top = title.top + title.height * 0.22;
  const lift = (top - seen.top(middleOfMoon)) / (seen.top(1) - seen.top(0));
  for (const moon of copiesOf(stage, "night-moon"))
    setTransform(moon, `translate(0 ${lift.toFixed(1)})`);
}

export function hideStarsBehindWords(studio: Studio): void {
  const { page, stage, room, shots } = studio;
  const { unit, isPhone } = room;
  const { night, end } = shots;
  const atEnd = nightSeenAt(room, night, end);
  const atLights = nightSeenAt(
    room,
    night,
    restingCamera(studio, isPhone ? "last-light" : "lights", "hill"),
  );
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
    (isPhone || left < title.left + title.width + 60 * unit || left > room.width - 420 * unit);
  const stars = copiesOf(stage, "night-stars").flatMap((sky) => findAll(sky, "circle"));
  for (const star of stars) {
    const [x, y] = [Number(star.getAttribute("cx")), Number(star.getAttribute("cy"))];
    const isHidden =
      isBehindEnd(atEnd.left(x), atEnd.top(y)) || isBehindTitle(atLights.left(x), atLights.top(y));
    fade(star, isHidden ? 0 : 1);
  }
}

const middleOfWall = 720;
const topOfDoor = 243;
const middleOfMoon = 8;
const edgeOfWords = 24;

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
  come: { x: 222, y: 142 },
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
