// What comes and goes on the floor of the gecko's wall on *Today*: the tortoise, and the cat on the router.
// The page moves the parts of these drawings (apps/web/src/features/acts/floor/), so each of them stands here where that
// movement begins. The still ones show one moment of it, for whoever wants less motion.

import {
  CatArms,
  CatBehind,
  CatHead,
} from "../../../apps/web/src/features/acts/cat/cat-drawing.tsx";
import { createFloorScene } from "../../../apps/web/src/features/acts/floor/floor-acts.ts";
import { still } from "../../../apps/web/src/features/words/moving/still.ts";
import { inksOf } from "./one-hand.js";
import { posed } from "./posed.js";

const onFloor = (x, y, scale, drawing) =>
  `<g transform="translate(${x} ${y}) scale(${scale})"><g data-part="on-floor">${drawing}</g></g>`;

// ---- the tortoise looks to the right, and 0 0 is the ground under it
const skin = "#c9c27a";
const skinFar = "#9c9452";
const leg = (name, colour) =>
  `<g data-part="leg-${name}"><path d="M0 0V1" stroke="${colour}" stroke-width="10"/></g>` +
  `<g data-part="foot-${name}"><path d="M-5.500 0V-4Q-5.500-9 0-9Q4-9 5-5Q7.500-4 7.500-1.500Q7.500 0 6 0Z" fill="${colour}"/></g>`;
const tortoise = (theme) =>
  `<g data-part="shade"><ellipse rx="33" ry="3.400" fill="${inksOf(theme).blue[2]}"/></g>` +
  leg("far-back", skinFar) +
  leg("far-front", skinFar) +
  `<g data-part="tail"><path d="M4-3L-9 1L4 3Z" fill="${skin}"/></g>` +
  leg("near-back", skin) +
  leg("near-front", skin) +
  `<g data-part="head"><path d="M6-13C17-13 21-18 24-21.500C25-26 28-28 32.500-28C40-28 42.500-18 36.500-14.500C34-13 30.500-13 28.500-13.500C23-8 18-5 6-5Z" fill="${skin}"/><path d="M33-16.500Q36-15.500 37.500-17" fill="none" stroke="#6b6535" stroke-width="1.300" stroke-linecap="round"/><g data-part="eye"><circle r="2.300" fill="#1d2430"/><circle cx=".8" cy="-.8" r=".8" fill="#ffffff"/></g><g data-part="lid"><path d="M-2.400 0Q0 1.800 2.400 0" fill="none" stroke="#1d2430" stroke-width="1.300" stroke-linecap="round"/></g></g>` +
  `<g data-part="shell"><path d="M-26-9C-26-30-13-36-2-36S22-30 22-9Z" fill="#7f9d5a"/><path d="M-26-9H22V-7Q22-5 19-5H-23Q-26-5-26-7Z" fill="#637a40"/><path d="M-10-11L-14-21L-6-30H3L10-21L6-11Z" fill="#9ab872"/></g>`;

const setsOff = (stopsAt) => (theme) =>
  onFloor(58, 249, 0.95, posed(createFloorScene("tortoise-sets-off"), tortoise(theme), stopsAt));
const isBack = (theme) =>
  onFloor(95, 249, "-.95 .95", posed(createFloorScene("tortoise-is-back"), tortoise(theme)));

// ---- the cat on the router, which stands on a low table
const inks = {
  light: { wood: "#c9814a", leg: "#a5652f", box: "#f6f8fb", edge: "#a9b9c9", off: "#8b9cab" },
  dark: { wood: "#8f5f45", leg: "#70463a", box: "#c9d3dc", edge: "#9fb0bd", off: "#4d5f6d" },
};
const behind = still(() => CatBehind({ canLie: true }));
// it never turns its head here and never says oh, so those parts of its face stay out of the file
const neverSeen = /<g[^>]* data-part="(?:cheek-left|cheek-right|oh)"[^>]*>.*?<\/g>/g;
const before = still(CatArms) + still(CatHead).replaceAll(neverSeen, "");
const catAt = (drawing) => `<g transform="translate(204 193) scale(1.02)">${drawing}</g>`;
const aerial = (side, x, colour) =>
  `<g transform="translate(${x} 196)"><path data-part="aerial-${side}" d="M0 0V-30" stroke="${colour}" stroke-width="4" stroke-linecap="round"/></g>`;
const lights = (off) =>
  [0, 1, 2]
    .map(
      (i) =>
        `<circle cx="${226 + i * 9}" cy="197" r="2" fill="${off}"/><circle data-part="light-${i}" cx="${226 + i * 9}" cy="197" r="2" fill="#9ab872"/>`,
    )
    .join("");
const router = (theme) => {
  const { wood, leg: legs, box, edge, off } = inks[theme];
  return (
    `<path d="M158 212L153 252H161L167 212ZM262 212L267 252H259L253 212Z" fill="${legs}"/><rect x="146" y="206" width="128" height="8" rx="3" fill="${wood}"/>` +
    aerial("left", 170, edge) +
    aerial("right", 250, edge) +
    catAt(behind) +
    `<rect x="164" y="192" width="92" height="14" rx="4" fill="${box}"/><path d="M164 200H256V202Q256 206 252 206H168Q164 206 164 202Z" fill="${edge}"/>` +
    lights(off) +
    catAt(before)
  );
};
const onRouter = (stopsAt) => (theme) =>
  onFloor(-54, 0, 1, posed(createFloorScene("cat-on-router"), router(theme), stopsAt));

export const onTheFloor = {
  "tortoise-in-shell": setsOff(),
  "tortoise-on-its-way": setsOff(5600),
  "tortoise-back": isBack,
  "cat-on-router": onRouter(),
  "cat-asleep-on-router": onRouter(7000),
};
