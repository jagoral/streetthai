import { seenAt } from "./camera.ts";
import { copiesOf, find, findAll } from "./film-error.ts";
import type { FilmWindow } from "./film-window.ts";
import { glow, nightSeenAt } from "./lamps.ts";
import type { Box } from "./drawing.ts";
import { appTargets } from "./pictures/app-picture.ts";
import { fade, setTransform } from "./placing.ts";
import { cart } from "./street-places.ts";
import { buttonOverRoad, politeWordOf, topOfRoadWords } from "./road.ts";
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
  const ride = seenAt(room, restingCamera(studio, "ride", "street"));
  const word = find<HTMLElement>(page, "#street-ride .change-word");
  const over = politeWordOf(road);
  wardrobe.style(word, "left", `${ride.left(over.x).toFixed(1)}px`);
  wardrobe.style(word, "top", `${ride.top(over.y).toFixed(1)}px`);
  wardrobe.style(word, "width", `${(ride.left(over.width) - ride.left(0)).toFixed(1)}px`);
  wardrobe.style(word, "height", `${(ride.top(over.height) - ride.top(0)).toFixed(1)}px`);
  const button = find<HTMLElement>(page, "#street-road");
  const overWords = ride.top(topOfRoadWords(road)) - buttonOverRoad(room.unit);
  const isPlacedByCss = room.isPhone;
  wardrobe.style(button, "left", isPlacedByCss ? "" : `${ride.left(road.start).toFixed(1)}px`);
  wardrobe.style(button, "top", isPlacedByCss ? "" : `${overWords.toFixed(1)}px`);
}

export function topOfPool({ height, isPhone }: Pick<FilmWindow, "height" | "isPhone">): number {
  if (isPhone) return height * 0.594;
  return height * (height < 540 ? 0.56 : 0.672);
}

/** The middle of the picture and the end of the phrase on a card in a wide window, as `film.css` places them. */
export function reachOfCard({ width, height, unit }: FilmWindow): readonly [number, number] {
  const half = 318 * Math.max(unit, Math.min(0.6, height / 650));
  return [width / 2 - half, width / 2 + half];
}

export function placeTopic({ page, room, wardrobe }: Studio): void {
  const topic = find<HTMLElement>(page, "#street-topic");
  wardrobe.style(topic, "--pool", `${topOfPool(room).toFixed(1)}px`);
  if (!room.isPhone) return;
  const [aside, drop] = [room.width / 2 - 26 * room.unit, 34 * room.unit];
  const round = Math.max(2.3 * room.width, (aside ** 2 + drop ** 2) / drop);
  wardrobe.style(topic, "--round", `${round.toFixed(1)}px`);
}

/** In the lowest windows the word over the free lights would lie on the link above it. */
export function placeFreeMark({ page, wardrobe }: Studio): void {
  const mark = find<HTMLElement>(page, "#street-bulbs .free-mark");
  const link = boxOf(find<HTMLElement>(page, "#street-see-all"));
  const top = mark.offsetTop - mark.offsetHeight;
  const isUnderLink = mark.offsetLeft < link.left + link.width + 8;
  const isCrammed = isUnderLink && top < link.top + link.height + 2;
  wardrobe.style(mark, "visibility", isCrammed ? "hidden" : "");
}

export function fitTopicLine({ page, wardrobe }: Studio): void {
  const card = page.querySelector<HTMLElement>("#street-topic .topic-card:not(.is-out)");
  const most = card?.querySelector(".say")?.clientWidth;
  if (card === null || most === undefined) return;
  for (const [part, share] of partsOfTopic) {
    const line = card.querySelector<HTMLElement>(part);
    if (line === null) continue;
    let fit = 1;
    wardrobe.style(card, share, "1");
    for (let step = 0; step < 3 && line.offsetWidth > most; step++) {
      fit = (fit * most) / line.offsetWidth - 0.005;
      wardrobe.style(card, share, fit.toFixed(3));
    }
  }
}

const partsOfTopic = [
  [".tone-line", "--fit"],
  [".english", "--fit-english"],
] as const;

export function hangMoonBesideTitle(studio: Studio): void {
  const { page, stage, room, shots } = studio;
  const { width, height, isPhone } = room;
  const stop = isPhone ? "last-light" : "lights";
  const seen = nightSeenAt(room, shots.night, restingCamera(studio, stop, "hill"));
  const title = boxOf(find<HTMLElement>(page, "#street-lights h2"));
  const link = boxOf(find<HTMLElement>(page, "#street-see-all"));
  const right = isPhone ? width - title.left : width * 0.9;
  const top = isPhone ? link.top + link.height + 38 * room.unit : height * 0.21;
  const moon = isPhone ? moons.tall : moons.wide;
  const aside = (right - seen.left(moon.right)) / (seen.left(1) - seen.left(0));
  const lift = (top - seen.top(moon.middle)) / (seen.top(1) - seen.top(0));
  for (const drawing of copiesOf(stage, "night-moon"))
    setTransform(drawing, `translate(${aside.toFixed(1)} ${lift.toFixed(1)})`);
}

export function hideStarsBehindWords(studio: Studio): void {
  const { page, stage, room, shots } = studio;
  const { unit, isPhone } = room;
  const { night, end } = shots;
  const atEnd = nightSeenAt(room, night, end);
  const atLights = nightSeenAt(room, night, restingCamera(studio, "lights", "hill"));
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
    left < title.left + title.width + 60 * unit;
  const stars = copiesOf(stage, "night-stars").flatMap((sky) => findAll(sky, "circle"));
  for (const star of stars) {
    const [x, y] = [Number(star.getAttribute("cx")), Number(star.getAttribute("cy"))];
    const isHidden =
      isPhone ||
      isBehindEnd(atEnd.left(x), atEnd.top(y)) ||
      isBehindTitle(atLights.left(x), atLights.top(y));
    fade(star, isHidden ? 0 : 1);
  }
}

/** At the door some lamps would hang over the logo or the words, or show only a slice of their glow. */
export function markLampsAtDoor(studio: Studio): void {
  const { page, stage, room, shots } = studio;
  const seen = nightSeenAt(room, shots.night, restingCamera(studio, "door", "hill"));
  const logo = boxOf(find<HTMLElement>(page, "#street-bar .logo"));
  const title = boxOf(find<HTMLElement>(page, "#street-door h2"));
  const lamps = findAll<SVGElement>(stage, "g.light").map((lamp) => {
    const bulb = find(lamp, "circle:nth-child(2)");
    const [x = 0, y = 0, r = 0] = ["cx", "cy", "r"].map((name) => Number(bulb.getAttribute(name)));
    const sidesOf = (reach: number) => ({
      left: seen.left(x - reach),
      right: seen.left(x + reach),
      top: seen.top(y - reach),
      bottom: seen.top(y + reach),
    });
    const [own, shine] = [sidesOf(r), sidesOf(glow * r)];
    const isAtLogo = own.left < logo.left + logo.width + 8 && own.top < logo.top + logo.height + 8;
    const isCut = shine.left < 0 || shine.top < 0 || shine.right > room.width;
    const isBehindWall = room.isPhone && shine.top < room.height;
    const isOnTitle =
      own.left < title.left + title.width &&
      own.right > title.left &&
      own.top < title.top + title.height &&
      own.bottom > title.top;
    return { lamp, shine, isOnTitle, isOut: isAtLogo || isCut || isBehindWall };
  });
  const isAcrossTitle = lamps.some(({ isOnTitle }) => isOnTitle);
  for (const { lamp, shine, isOut } of lamps)
    lamp.classList.toggle("is-in-the-way", shine.bottom > 0 && (isAcrossTitle || isOut));
  const isAnyShown = lamps.some(({ shine, isOut }) => !isOut && shine.top < room.height);
  for (const string of copiesOf(page, "night-lights"))
    find(string, "path").classList.toggle("is-in-the-way", isAcrossTitle || !isAnyShown);
}

const moons = {
  tall: { right: 362, middle: 8 },
  wide: { right: 1262, middle: 92 },
} as const;
const edgeOfWords = 24;

interface Spot {
  readonly x: number;
  readonly y: number;
  readonly isFromRight?: boolean;
}

const widePlaces: Readonly<Record<string, Spot>> = {
  percent: { x: 402, y: 412 },
  ahead: { x: 1090, y: 290 },
  come: { x: 876, y: 237 },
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
