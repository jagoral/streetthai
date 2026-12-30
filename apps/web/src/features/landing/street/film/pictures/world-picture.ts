import bee from "../art/bee.svg?raw";
import driver from "../art/driver.svg?raw";
import nightTall from "../art/night-tall.svg?raw";
import nightWide from "../art/night-wide.svg?raw";
import { forWhom, streetWords } from "../../street-words.ts";
import type { StreetContent } from "../../street-content.ts";
import { drawGlass, type GlassOptions } from "../../tea-glass.ts";
import { box, dot, escaped, insideOf, named } from "../drawing.ts";
import type { FilmWindow } from "../film-window.ts";
import { groundFrom, lowestGround, type Road, type RoadWord } from "../road.ts";
import { strokesMarkup } from "../tone-stroke.ts";
import { drawApp } from "./app-picture.ts";
import { drawHighWall, drawHouse, drawPin, palm } from "./house-picture.ts";
import { drawSign, drawStall, type StallParts } from "./stall-picture.ts";

const farGroundColour = "#e3eddf";
export const groundColour = "#cbdcc4";
export const nearGroundColour = "#bad0b2";

export interface WorldOptions {
  readonly room: FilmWindow;
  readonly road: Road;
  readonly street: StreetContent;
}

export interface WorldParts {
  readonly hill: string;
  readonly house: string;
  readonly night: string;
  readonly nightStall: string;
  readonly nightVehicle: string;
  readonly highWall: string;
  readonly words: string;
  ground(colour: string): string;
  readonly roadLine: string;
  /** The first row of the road on a phone. It fades away before the second row begins. */
  readonly farGround: string;
  readonly pin: string;
  readonly palms: string;
  readonly clouds: string;
  readonly vehicle: string;
  readonly spokes: string;
  readonly cart: StallParts;
  readonly phone: string;
}

export function drawParts({ room: { isPhone }, road, street }: WorldOptions): WorldParts {
  const { sign, lines } = street;
  return {
    ...drawHouse(insideOf(bee)),
    ...nightParts(drawNight(isPhone, sign)),
    highWall: drawHighWall(),
    words: `${drawWords(road)}${drawMeanings(road, lines.stop.said)}`,
    ground: (colour) => `<path d="M${road.edge}V9000H${groundFrom}Z" fill="${colour}"/>`,
    roadLine: drawRoadLine(road),
    farGround: drawFarGround(road),
    pin: `<g transform="translate(-104 9)">${drawPin()}</g>`,
    palms: palm(26, 0, 0.62) + palm(46, 3, 0.46),
    clouds: clouds.map(({ x, y, size }) => cloud(x, y, size)).join(""),
    vehicle: insideOf(driver).replaceAll(spokes, ""),
    spokes: `${
      insideOf(driver)
        .match(spokes)?.[0]
        ?.replace(/ id="[^"]+"/, "") ?? ""
    }${dot(0, 0, 3.6, "#dbe2ef")}${dot(0, 0, 1.44, "#8197b8")}`,
    cart: drawStall({ isPhone, sign }),
    phone: drawApp(lines),
  };
}

const clouds = [
  { x: 0, y: 0, size: 1 },
  { x: 330, y: 78, size: 0.62 },
] as const;

function cloud(x: number, y: number, size: number): string {
  return `<path transform="translate(${x} ${y}) scale(${size})" d="M-86 24H84A25 25 0 0 0 86 -26A44 44 0 0 0 8 -46A32 32 0 0 0 -50 -26A26 26 0 0 0 -86 24Z" fill="#f7f9fc"/>`;
}

function nightParts(night: string) {
  const holder = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  holder.innerHTML = night;
  const take = (selectors: readonly string[]) => {
    const taken = new Set(
      selectors.map((selector) =>
        [...holder.children].find((part) => part.matches(selector) || part.querySelector(selector)),
      ),
    );
    return [...taken]
      .map((part) => {
        part?.remove();
        return part?.outerHTML ?? "";
      })
      .join("");
  };
  const nightStall = take(["#street-night-stall-ground", "#street-night-stall-awning"]);
  const nightVehicle = take([
    "#street-night-beam",
    "#street-night-tuk-ground",
    "#street-night-tuk-body",
  ]);
  return { night: holder.innerHTML, nightStall, nightVehicle };
}

const spokes = /<g id="street-wheel-(?:back|front)"[^]*?<\/g>/g;

export function drawCup(options: Omit<GlassOptions, "idPrefix">): string {
  return drawGlass({ ...options, idPrefix: "street-cup" });
}

function drawNight(isPhone: boolean, sign: string | undefined): string {
  const night = insideOf(isPhone ? nightTall : nightWide);
  const awning = '<g id="street-night-stall-awning">';
  return sign === undefined ? night : night.replace(awning, () => `${drawSign(sign)}${awning}`);
}

function drawWords({ words, size, base }: Road): string {
  const drawn = words.map(({ parts, joint }) => {
    const line =
      joint === undefined
        ? ""
        : box(
            {
              x: joint,
              y: base - 0.31 * size,
              width: 0.22 * size,
              height: 0.115 * size,
              round: 0.058 * size,
            },
            "var(--muted-foreground)",
          );
    const sounds = parts.map(
      ({ x, sound, tone }, index) =>
        `<g><text x="${x.toFixed(1)}" y="${base.toFixed(1)}" fill="var(--tone-${tone})">${escaped(sound)}</text>${index > 0 ? line : ""}</g>`,
    );
    return `<g class="word-up hit"><g>${sounds.join("")}</g></g>`;
  });
  return named(
    "words",
    drawn.join(""),
    `font-family="var(--font-sound)" font-weight="600" font-size="${size}"`,
  );
}

function drawRoadLine({ strokes, size }: Road): string {
  const ball = `${dot(0, 0, 0.44 * size, "var(--ground)")}${dot(0, 0, 0.35 * size, "var(--foreground)")}`;
  return named(
    "road-line",
    `${strokesMarkup(strokes, 0.29 * size)}<g class="dball">${ball}</g>`,
    'class="hit" fill="none" stroke-linecap="round"',
  );
}

function drawFarGround(road: Road): string {
  const from = lowestGround(road);
  const haze = `<linearGradient id="street-haze" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${from.toFixed(0)}" y2="${(from + 1.1 * road.size).toFixed(0)}"><stop stop-color="${groundColour}"/><stop offset="1" stop-color="${farGroundColour}"/></linearGradient>`;
  return `<defs>${haze}</defs><path d="M${road.edge}V9000H${groundFrom}Z" fill="url(#street-haze)"/>`;
}

function drawMeanings(
  { words, meanings: { size, base } }: Road,
  { wordMeanings, voice }: StreetContent["lines"]["stop"]["said"],
): string {
  const drawn = words
    .map((word, index) => {
      const x = middleOf(word).toFixed(1);
      const meaning = wordMeanings[index];
      const who =
        meaning === undefined
          ? ` <tspan class="whom" fill="var(--muted-foreground)">${forWhom[voice]}</tspan>`
          : "";
      return `<text x="${x}" y="${base.toFixed(1)}">${escaped(meaning ?? streetWords.politeWord)}${who}</text>`;
    })
    .join("");
  return named(
    "road-means",
    drawn,
    `text-anchor="middle" font-family="var(--font-interface)" fill="var(--foreground)" font-size="${size.toFixed(1)}"`,
  );
}

function middleOf({ start, end }: RoadWord): number {
  return (start + end) / 2;
}
