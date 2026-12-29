import bee from "../art/bee.svg?raw";
import driver from "../art/driver.svg?raw";
import nightTall from "../art/night-tall.svg?raw";
import nightWide from "../art/night-wide.svg?raw";
import { forWhom, streetWords } from "../../street-words.ts";
import type { StreetContent } from "../../street-content.ts";
import { drawGlass, type GlassOptions } from "../../tea-glass.ts";
import { box, dot, escaped, insideOf, named } from "../drawing.ts";
import type { FilmWindow } from "../film-window.ts";
import type { NightStreet } from "../night-street.ts";
import { groundFrom, type Road, type RoadWord } from "../road.ts";
import { strokesMarkup } from "../tone-stroke.ts";
import { drawApp } from "./app-picture.ts";
import { drawHedge } from "./hedge-picture.ts";
import { drawHighWall, drawHouse, drawPin } from "./house-picture.ts";
import { drawSign, drawStall } from "./stall-picture.ts";

export interface WorldOptions {
  readonly room: FilmWindow;
  readonly road: Road;
  readonly night: NightStreet;
  readonly street: StreetContent;
  readonly glass: string;
}

export function drawWorld({ room: { isPhone }, road, night, street, glass }: WorldOptions): string {
  const { sign, lines } = street;
  const uphill = named(
    "uphill",
    '<g id="street-uphill-vehicle"><use href="#street-vehicle-art"/></g><g id="street-uphill-cup"><use href="#street-cup-art"/></g>',
  );
  const back = `scale(${1 / night.unitsPerDayUnit}) translate(${-night.houseX} ${-night.houseY})`;
  return `<circle id="street-sun" fill="#ffd83d"/>
${named(
  "hill",
  `${named("day", drawHouse({ room: insideOf(bee), between: uphill }))}${named("night", drawNight(isPhone, sign), `transform="${back}"`)}${isPhone ? drawHighWall() : ""}`,
)}
${named(
  "near",
  `${drawWords(road)}
<path d="M${road.edge}V9000H${groundFrom}Z" fill="#cbdcc4"/>
${drawRoadLine(road)}
${named("road-means", drawMeanings(road, lines.stop.said), 'text-anchor="middle" font-family="var(--font-interface)" fill="var(--foreground)"')}
${named("pin", drawPin())}
${named("vehicle", named("vehicle-art", insideOf(driver)))}
${named("cart", drawStall({ isPhone, sign }))}
${named("cup", named("cup-art", glass))}`,
)}`;
}

export function drawNearby({ isPhone }: FilmWindow, lines: StreetContent["lines"]): string {
  return `${isPhone ? named("hedge", drawHedge()) : ""}${named("phone", drawApp(lines))}`;
}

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

function drawMeanings(
  { words }: Road,
  { wordMeanings, voice }: StreetContent["lines"]["stop"]["said"],
): string {
  return words
    .map((word, index) => {
      const middle = middleOf(word);
      const meaning = wordMeanings[index];
      const isPoliteWord = meaning === undefined;
      const who = `<tspan x="${middle}" dy="1.25em" fill="var(--muted-foreground)">${forWhom[voice]}</tspan>`;
      return `<text x="${middle}">${escaped(meaning ?? streetWords.politeWord)}${isPoliteWord ? who : ""}</text>`;
    })
    .join("");
}

function middleOf({ start, end }: RoadWord): string {
  return ((start + end) / 2).toFixed(1);
}
