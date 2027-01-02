// What the story puts into a street scene, each on no ground, in the coordinates of the tile of that scene (164 x 112).
// The app lays them over the scene, so none of them may lie under something of the scene, unless it draws that once more.

import { bus } from "./bus-station.js";
import { fan } from "./gifts.js";
import { BIKE, helmet, wires } from "./ride.js";
import { pieInBag } from "./trips.js";

const COLOURS = {
  light: {
    shade: "#123a52",
    a: "#cf9c66",
    b: "#ad7a48",
    t: "#e3b883",
    in: "#8a5c40",
    cord: "#fff6df",
    cord1: "#e2cfa9",
    paper: "#ffffff",
    print: "#8fa4b8",
    stub: "#f0705a",
    tableCast: "#3d8fbd",
    chair: "#fffaf0",
    chair1: "#e3d3cb",
    chair2: "#c9b3b4",
    foam: "#fffdf6",
    foam1: "#dde3ea",
    foam2: "#b9c3d2",
    band: "#e05f86",
    night: "#1f3070",
    wax: "#fffaf0",
    wax1: "#ecd3c0",
    flame: "#fffdf2",
    flame1: "#ffd27a",
    glow: "#ffe6b8",
    bulb: "#8fb0b4",
    bulb1: "#c3d8d6",
    socket: "#14204a",
    wall: "#4d8682",
  },
  dark: {
    shade: "#03121d",
    a: "#b98456",
    b: "#8c5e3b",
    t: "#d3a271",
    in: "#54362a",
    cord: "#f2e6c8",
    cord1: "#cbb48e",
    paper: "#fff8ea",
    print: "#8b93a8",
    stub: "#e0634e",
    tableCast: "#2c5f8e",
    chair: "#f6e6d2",
    chair1: "#c9a9a6",
    chair2: "#94707f",
    foam: "#f7f3ea",
    foam1: "#c4cdd8",
    foam2: "#8d9cb2",
    band: "#d9567c",
    night: "#1c2b66",
    wax: "#fff6e4",
    wax1: "#e3bfae",
    flame: "#fffbe8",
    flame1: "#ffcf73",
    glow: "#ffe2ae",
    bulb: "#8baaae",
    bulb1: "#bcd2d0",
    socket: "#121c42",
    wall: "#4c8480",
  },
};

const P = (d, fill, more = "") => `<path d="${d}" fill="${fill}"${more}/>`;
const L = (d, stroke, w, more = "") =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}"${more}/>`;
const at = (x, y, html, more = "") => `<g transform="translate(${x} ${y})${more}">${html}</g>`;
const part = (name, html) => `<g data-part="${name}">${html}</g>`;

// ---- the brown box that he takes to the bus and brings back. 0 0 is the middle of its front edge at the foot, 30 wide
const bow = (C) =>
  L("M0 0C-3 2.500 -5 4.500 -5.500 7M0 0C2.500 2.500 4 4 6 6", C.cord1, 1.3) +
  L(
    "M0 0C-4 -5.500 -9 -5 -8.500 -2S-3 .8 0 0C4 -5.500 9 -5.500 8.800 -2.500S3 .8 0 0Z",
    C.cord,
    1.5,
  ) +
  P("M-1.500 -1.500H1.500V1.500H-1.500Z", C.cord);
const sides = (C) =>
  P("M-15 -18H15V0H-15Z", C.a) +
  P("M15 -18L20 -23V-5L15 0Z", C.b) +
  P("M-15 -18L-10 -23H20L15 -18Z", C.t);
const tied = (C, more = "") =>
  part(
    "box",
    sides(C) +
      L("M-15 -9H15L20 -14", C.cord1, 1.4) +
      more +
      L("M-1 0V-18L4 -23", C.cord, 1.4) +
      at(1.5, -20.5, bow(C)),
  );
const ticket = (C) =>
  part(
    "ticket",
    at(
      -7.8,
      -9.5,
      P("M-5.500 -4.500H5.500V4.500H-5.500Z", C.paper) +
        P("M2.800 -4.500H5.500V4.500H2.800Z", C.stub) +
        L("M-4 -2H1.300M-4 2.800H-.5", C.print, 0.9),
      " rotate(-8)",
    ) + L("M-15 -9H-1", C.cord, 1.4),
  );
// He has untied it. In it lies a helmet like his own, only a very small one
const open = (C, theme) =>
  P("M-15 -18L-10 -23H20L15 -18Z", C.in) +
  P("M-10 -23L-8.500 -29H18L20 -23Z", C.b) +
  at(2, -24, part("small-helmet", at(0, 0, helmet(BIKE[theme], 0), " scale(.52)"))) +
  part(
    "box",
    P("M-15 -18H15V0H-15Z", C.a) +
      P("M15 -18L20 -23V-5L15 0Z", C.b) +
      P("M-15 -18L-10 -23L-18.500 -25.500L-24 -20.500Z", C.t) +
      P("M15 -18L20 -23L28.500 -19.500L23.500 -14Z", C.t) +
      P("M-15 -18H15L12.500 -10.500H-12.500Z", C.t) +
      L(
        "M-9 -17.500C-10.500 -12 -7 -6 -8.500 1C-9.300 5 -6 7 -7.500 11M6 -17.500C7.500 -13 5 -9 6.500 -4",
        C.cord,
        1.3,
      ),
  );
const onStool = (html, C) =>
  at(26.5, 88, P("M-15 0H15L19 3H-10Z", C.shade, ' opacity=".25"') + html);
// in the basket it lies under his helmet. In the centimetres of the motorbike, see ride.js
const inBasket = (C, theme) =>
  at(
    98,
    136,
    part(
      "box",
      P("M-28 -95L3 -90L1 -67.500L-20.500 -71.500Z", C.a) +
        P("M3 -90L17.500 -94L13.700 -71.300L1 -67.500Z", C.b) +
        L("M-25 -84L2.500 -79.500L15.500 -83", C.cord1, 1.8) +
        L("M-13.500 -93L-10 -69.500", C.cord, 1.8) +
        at(-12, -82, bow(C), " rotate(6) scale(1.1)"),
    ) + wires(BIKE[theme]),
    " scale(.84)",
  );

// ---- what stands at the long table
const pies = (C, theme) =>
  P("M124 54L150 49.500L164 52.500V56L130 58.500Z", C.tableCast, ' opacity=".55"') +
  [
    [151, 52.5, 5],
    [141, 54.5, -4],
    [131, 56.5, 3],
  ]
    .map(([x, y, turn]) => at(x, y, part("pie", pieInBag(theme, turn))))
    .join("");
// Beside his stool: a chair with a back, and nothing lies on it
const emptyChair = (C) =>
  at(
    -5,
    1.5,
    part(
      "empty-chair",
      P("M144.500 86L148 86.500L146.500 112H142ZM165 84L168 83V112H164Z", C.chair2) +
        P("M143.500 82.500L165 79L170 82L149.500 86Z", C.chair1) +
        P("M149.500 86L171 82V87L149.500 91ZM149.500 88L154 88L152.500 112H147Z", C.chair) +
        P("M149.500 89.500L171 85.500V87L149.500 91Z", C.chair1) +
        `<path fill-rule="evenodd" fill="${C.chair}" d="M148 63Q148 60 151 59.500L170 56V83L151.500 86Q149.500 86 149.300 84ZM152.800 65.500L153.700 81L157.300 80.400L156.800 64.800ZM159.800 64.300L160.300 79.900L164 79.300V63.600Z"/>` +
        P(
          "M148 63Q148 60 151 59.500L146 59Q143.500 59.500 143.700 62L145.500 83L149.300 84Z",
          C.chair1,
        ),
    ),
  );
// ---- his dinner from the stall, late in the evening and still closed. It stands on the handlebar, held by two rubber bands
const foodBox = (C) =>
  at(
    80,
    91,
    P("M-19 0H19L24 3H-14Z", C.shade, ' opacity=".25"') +
      part(
        "food-box",
        P("M-19 -9H19L16 0H-16Z", C.foam1) +
          P("M9 -9H19L16 0H8Z", C.foam2) +
          P("M-17 -17Q-16.500 -19 -14 -19H14Q16.500 -19 17 -17L19.500 -10.500H-19.500Z", C.foam) +
          P("M9 -19H14Q16.500 -19 17 -17L19.500 -10.500H11Z", C.foam1) +
          P("M-20.500 -11H20.500V-8H-20.500Z", C.foam) +
          P("M-4 -11.500H4V-6H-4Z", C.foam1) +
          P("M-12 -19H-10.300L-10.800 0H-12.500ZM8 -19H9.700L10.500 0H8.800Z", C.band),
      ),
  );
// ---- three fans at the closed stall, each from somebody else
const threeFans = (_, theme) =>
  [
    ["teal", 92, 104, 0.53],
    ["yellow", 40, 102, 0.51],
    ["purple", 66, 108, 0.55],
  ]
    .map(([hue, x, y, k]) => at(x, y, fan(theme, hue, hue === "purple"), ` scale(${k})`))
    .join("");

// ---- late in the evening the power is out. The night lies over the whole scene, but not where something still shines
const night = (C, opacity, hole) =>
  P(`M0 0H164V112H0Z${hole}`, C.night, ` fill-rule="evenodd" opacity="${opacity}"`);
const round = (x, y, r, high = r) =>
  `M${x - r} ${y}a${r} ${high} 0 1 0 ${2 * r} 0a${r} ${high} 0 1 0 ${-2 * r} 0Z`;
const candle = (C) =>
  part(
    "candle",
    P("M-5.500 0Q0 -2.600 5.500 0Q0 3 -5.500 0Z", C.glow) +
      P("M-2.200 -12Q0 -13 2.200 -12V-.3Q0 .8 -2.200 -.3Z", C.wax) +
      P("M.700 -12.500Q1.600 -12.400 2.200 -12V-.3Q1.500 .100 .700 .2Z", C.wax1) +
      P("M-2.200 -12Q-2.800 -8.500 -2.200 -6.500Q-1.300 -8 -1.300 -12.400Z", C.wax1) +
      part(
        "flame",
        P("M0 -20.500C2.800 -16.500 2.400 -12.800 0 -12.800S-2.800 -16.500 0 -20.500Z", C.flame1) +
          P("M0 -17.500C1.300 -15.500 1.200 -13.300 0 -13.300S-1.300 -15.500 0 -17.500Z", C.flame),
      ),
  );
const byCandle = (C) =>
  night(C, 0.4, round(64, 46, 84, 64)) +
  night(C, 0.42, round(64, 46, 63, 46)) +
  P(round(64, 42.5, 8), C.glow, ' opacity=".45"') +
  at(64, 59, candle(C));
// His lamp is dead, and the headlight finds the stripes of the vest
const byHeadlight = (C) =>
  P(round(60, 38, 12.2), C.wall) +
  part(
    "lamp",
    P(round(60, 37, 4.8), C.bulb) +
      P("M57 35.500Q58 33.500 60 33.400L59.600 35Q58.500 35.200 57 35.500Z", C.bulb1) +
      P("M59.550 25H60.450V28H62.700L63.200 33H56.800L57.300 28H59.550Z", C.socket),
  ) +
  night(C, 0.36, "M0 -6L96 18A34 34 0 1 1 96 74L0 108Z") +
  night(C, 0.3, "M0 8L102 27A22 22 0 1 1 102 63L0 92Z") +
  part(
    "headlight",
    P(
      "M105.800 41.500L114 38Q116.700 43.500 115.500 52L110 52.700Q106.800 48 105.800 41.500Z",
      C.flame,
    ),
  );

const THINGS = {
  "ride/motorbike": {
    box: (C) => onStool(tied(C), C),
    "box-open": (C, theme) => onStool(open(C, theme), C),
    "box-with-ticket": (C) => onStool(tied(C, ticket(C)), C),
    "box-in-basket": inBasket,
    "power-out": byHeadlight,
  },
  "ride/traffic": { "food-box": foodBox },
  "stall/dinner": { pies, "empty-chair": emptyChair, "power-out": byCandle },
  "stall/closed": { "three-fans": threeFans },
  "trips/bus-station": {
    bus: (C, theme) => bus(theme),
    helmet: (C, theme) =>
      at(39, 74.5, part("helmet", at(0, 0, helmet(BIKE[theme], 0), " scale(.66)"))),
    box: (C) => at(73, 86.5, P("M-15 0H15L19 2H-17Z", C.shade, ' opacity=".25"') + tied(C)),
  },
};

export default {
  names: Object.fromEntries(
    Object.entries(THINGS).map(([scene, things]) => [scene, Object.keys(things)]),
  ),
  draw: ({ scene, name, theme }) =>
    `<svg viewBox="0 0 164 112">${THINGS[scene][name](COLOURS[theme], theme)}</svg>`,
};
