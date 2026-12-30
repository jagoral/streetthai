import bee from "../art/bee.svg?raw";
import driver from "../art/driver.svg?raw";
import nightTall from "../art/night-tall.svg?raw";
import nightWide from "../art/night-wide.svg?raw";
import { forWhom, streetWords } from "../../street-words.ts";
import type { StreetContent } from "../../street-content.ts";
import { drawGlass, type GlassOptions } from "../../tea-glass.ts";
import { box, dot, escaped, insideOf, named } from "../drawing.ts";
import type { FilmWindow } from "../film-window.ts";
import { groundFrom, type Road, type RoadWord } from "../road.ts";
import { strokesMarkup } from "../tone-stroke.ts";
import { drawApp } from "./app-picture.ts";
import { drawHedge } from "./hedge-picture.ts";
import { drawHighWall, drawHouse, drawPin } from "./house-picture.ts";
import { drawSign, drawStall, type StallParts } from "./stall-picture.ts";

export const groundColour = "#cbdcc4";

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
  readonly ground: string;
  readonly roadLine: string;
  meanings(places: Omit<MeaningPlaces, "top"> & { readonly air: number }): string;
  readonly pin: string;
  readonly vehicle: string;
  readonly spokes: string;
  readonly cart: StallParts;
  readonly hedge: string;
  readonly phone: string;
}

export function drawParts({ room: { isPhone }, road, street }: WorldOptions): WorldParts {
  const { sign, lines } = street;
  return {
    ...drawHouse(insideOf(bee)),
    ...nightParts(drawNight(isPhone, sign)),
    highWall: drawHighWall(),
    words: drawWords(road),
    ground: `<path d="M${road.edge}V9000H${groundFrom}Z" fill="${groundColour}"/>`,
    roadLine: drawRoadLine(road),
    meanings: ({ size, air, rightEdge }) => {
      const lowest = 0.475 * road.steepness * road.size;
      const under = road.half + air + 0.8 * size;
      return named(
        "road-means",
        drawMeanings(road, lines.stop.said, { top: lowest + under, size, rightEdge }),
        `text-anchor="middle" font-family="var(--font-interface)" fill="var(--foreground)" font-size="${size.toFixed(1)}"`,
      );
    },
    pin: `<g transform="translate(-104 9)">${drawPin()}</g>`,
    vehicle: insideOf(driver).replaceAll(spokes, ""),
    spokes: `${
      insideOf(driver)
        .match(spokes)?.[0]
        ?.replace(/ id="[^"]+"/, "") ?? ""
    }${dot(0, 0, 3.6, "#dbe2ef")}${dot(0, 0, 1.44, "#8197b8")}`,
    cart: drawStall({ isPhone, sign }),
    hedge: isPhone ? drawHedge() : "",
    phone: drawApp(lines),
  };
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

interface MeaningPlaces {
  readonly top: number;
  readonly size: number;
  /** The last meaning ends here. Without it each stands under the middle of its word. */
  readonly rightEdge: number | undefined;
}

function drawMeanings(
  { words }: Road,
  { wordMeanings, voice }: StreetContent["lines"]["stop"]["said"],
  { top, size, rightEdge }: MeaningPlaces,
): string {
  const meanings = words.map((_, index) => wordMeanings[index] ?? streetWords.politeWord);
  let most = rightEdge ?? Number.POSITIVE_INFINITY;
  return words
    .map((word, index) => ({ word, meaning: meanings[index] ?? "", index }))
    .toReversed()
    .map(({ word, meaning, index }) => {
      const half = (meaning.length * widthOfLetter * size) / 2;
      const middle = Math.min(middleOf(word), most - half);
      most = middle - half - 0.55 * size;
      const x = middle.toFixed(1);
      const who =
        wordMeanings[index] === undefined
          ? `<tspan x="${x}" dy="1.25em" fill="var(--muted-foreground)">${forWhom[voice]}</tspan>`
          : "";
      return `<text x="${x}" y="${top.toFixed(1)}">${escaped(meaning)}${who}</text>`;
    })
    .join("");
}

const widthOfLetter = 0.49;

function middleOf({ start, end }: RoadWord): number {
  return (start + end) / 2;
}
