// What may stand or hang on the small wall of the gecko, each on no ground, in the coordinates of that wall (342 x 262).
// The app lays them over the wall, also two at a time, so none of them comes near the gecko.
// The wall, in gecko.js: the lamp hangs at 204, the floor begins at 238, the door goes from 257 to the edge, its knob is at 273 158.

import { blob, dot, egg } from "./gecko.js";
import { atTheDoor } from "./gifts.js";

const COLOURS = {
  light: {
    cast: "#d3dcb9",
    paper: "#ffffff",
    side: "#eaf0f8",
    fold: "#d9e3f0",
    under: "#bfcde0",
    seal: "#e0523f",
    mark: "#ffe3d6",
    knob: "#ffd76a",
    shade: "#123a52",
    floorCast: "#4a8798",
    case: "#b06d45",
    caseL: "#c98a5e",
    caseD: "#94553a",
    strap: "#6e3b3c",
    strapL: "#8c5150",
    brass: "#f3cd78",
    brassD: "#cf9d55",
    tag: "#fff6df",
    cloth: "#fff1e0",
    check: "#e8664c",
    orange: "#f5983f",
    orangeD: "#e07a2c",
    leaf: "#5ea845",
    bag: "#dff0f4",
    bagD: "#bcd6df",
    bagL: "#ffffff",
    cord: "#a8456a",
    film: "#f4fbfb",
    edge: "#ffffff",
    mango: "#ffb938",
    mangoL: "#ffd667",
    mangoD: "#ee8f2a",
    stalk: "#8c5a4e",
    box: "#ffffff",
    boxL: "#eaf0f8",
    boxD: "#ccd8e6",
  },
  dark: {
    cast: "#34696c",
    paper: "#f6f7fa",
    side: "#dfe6ef",
    fold: "#c9d4e2",
    under: "#9fb2c6",
    seal: "#d94c3b",
    mark: "#ffe0d2",
    knob: "#e9c874",
    shade: "#03121d",
    floorCast: "#091e2d",
    case: "#9a5c3d",
    caseL: "#b87a53",
    caseD: "#7a4432",
    strap: "#4f2a30",
    strapL: "#6c3d41",
    brass: "#e3c07a",
    brassD: "#b58a50",
    tag: "#efe6cf",
    cloth: "#f1e2cf",
    check: "#d95b45",
    orange: "#f08c3c",
    orangeD: "#cf6a2c",
    leaf: "#579c46",
    bag: "#cfe0e4",
    bagD: "#9fb9c4",
    bagL: "#f2f8f9",
    cord: "#a8456a",
    film: "#e6ecdf",
    edge: "#dcebee",
    mango: "#f2cf5e",
    mangoL: "#f9e391",
    mangoD: "#e0974f",
    stalk: "#7d5047",
    box: "#eef2f6",
    boxL: "#d5dee8",
    boxD: "#aebccb",
  },
};

const f1 = (v) => +v.toFixed(1);
const fill = (d, colour, more = "") => `<path d="${d}" fill="${colour}"${more}/>`;
const box = (x, y, w, h, r, colour) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${colour}"/>`;
const put = (x, y, html, more = "") => `<g transform="translate(${x} ${y})${more}">${html}</g>`;
const part = (name, html) => `<g data-part="${name}">${html}</g>`;
// thrown on what is behind it, away from the lamp
const cast = (d, C) => fill(d, C.shade, ' opacity=".2"');

// ---- the envelope leans on the skirting, sealed with the foot of the gecko
const envelope = (C) => {
  const seal = blob(
    Array.from({ length: 16 }, (_, i) => {
      const t = (i / 16) * 2 * Math.PI,
        r = i % 2 ? 9.6 : 8.3;
      return [Math.cos(t) * r, Math.sin(t) * r];
    }),
  );
  const toes = [
    [-62, 1],
    [-30, 1.15],
    [0, 1.25],
    [30, 1.15],
    [62, 1],
  ]
    .map(([a, l]) => {
      const t = ((a - 90) * Math.PI) / 180;
      return egg([Math.cos(t) * 4.6 * l, 1.5 + Math.sin(t) * 4.6 * l], 1.6, 1, a - 90, C.mark);
    })
    .join("");
  return put(
    142,
    207.5,
    part(
      "envelope",
      fill("M-37 -18H-30V22H-37Z", C.cast) +
        box(-33, -22, 66, 44, 2.5, C.side) +
        fill(
          "M-32 21.500L-3 -1Q0 -3 3 -1L32 21.500Q31.500 22 30.500 22H-30.500Q-31.500 22 -32 21.500Z",
          C.fold,
        ) +
        fill("M-33 -18L-4 7.500Q0 10.500 4 7.500L33 -18V-20H-33Z", C.under) +
        fill("M-33 -19.500Q-33 -22 -30.500 -22H30.500Q33 -22 33 -19.500L4 5Q0 8 -4 5Z", C.paper) +
        put(0, 4, fill(seal, C.seal) + dot([0, 2], 2.1, C.mark) + toes),
    ),
    " rotate(-4)",
  );
};

// ---- an old suitcase in front of the door, 0 0 is the middle of its foot. Packed in a hurry: a checked cloth hangs out. Nobody has written on its tag
const suitcase = (C) => {
  const strap = (x) =>
    fill(`M${x} -54H${x + 9}V0H${x}Z`, C.strap) +
    fill(`M${x} -54H${x + 2.5}V0H${x}Z`, C.strapL) +
    box(x - 2, -38, 13, 11, 2, C.brass) +
    fill(
      `M${x - 2} -30V-29Q${x - 2} -27 ${x} -27H${x + 9}Q${x + 11} -27 ${x + 11} -29V-30Z`,
      C.brassD,
    ) +
    box(x + 1.5, -35, 6, 5, 1, C.strap);
  return put(
    294,
    254,
    fill("M-44 -1L-34 -16H49V3H-40Q-44 3 -44 -1Z", C.floorCast) +
      cast("M43 -16H52V-52L43 -47Z", C) +
      part(
        "suitcase",
        fill(
          "M-11 -53V-58Q-11 -64 -5 -64H5Q11 -64 11 -58V-53H7V-57Q7 -60 4 -60H-4Q-7 -60 -7 -57V-53Z",
          C.strap,
        ) +
          fill("M-43 -46Q-43 -54 -35 -54H35Q43 -54 43 -46V-6Q43 0 37 0H-37Q-43 0 -43 -6Z", C.case) +
          fill("M-43 -45V-46Q-43 -54 -35 -54H35Q43 -54 43 -46V-45Z", C.caseL) +
          fill(
            "M32 -54H35Q43 -54 43 -46V-6Q43 0 37 0H-37Q-43 0 -43 -6V-8H30Q32 -8 32 -10Z",
            C.caseD,
          ) +
          box(-43, -33.5, 86, 2, 0, C.caseD) +
          strap(-29) +
          strap(20) +
          fill(
            "M-13 -33.500H10C8.500 -29 10 -24 7.500 -20C5.500 -17.500 3 -19 1 -21.500C-1 -23.500 -3 -21.500 -5.500 -20C-9.500 -18 -9 -27 -13 -33.500Z",
            C.cloth,
          ) +
          fill(
            "M-8.200 -33.500H-5.200C-3.500 -29 -4.500 -24.500 -4 -21L-6.800 -19.500C-7.200 -24 -6.500 -29 -8.200 -33.500ZM2 -33.500H5C6.500 -29 5 -24 6 -18.900L3.300 -19.300C2.300 -24 3.500 -29 2 -33.500ZM-11.200 -29.800C-5 -28.300 3 -30.500 9 -29.500L8.700 -26.700C3 -27.500 -5 -25.300 -10.200 -26.800Z",
            C.check,
          ) +
          fill(
            "M-43 -40V-46Q-43 -54 -35 -54H-31Q-33 -43 -43 -40ZM43 -40V-46Q43 -54 35 -54H32.500Q34 -43 43 -40ZM-43 -11V-6Q-43 0 -37 0H-31.500Q-33 -9 -43 -11ZM43 -11V-6Q43 0 37 0H32.500Q34 -9 43 -11Z",
            C.brassD,
          ) +
          box(-13, -56, 8, 4, 1, C.brass) +
          box(5, -56, 8, 4, 1, C.brass) +
          put(
            9,
            -59,
            fill("M-.6 0H.6V4H-.6Z", C.tag) +
              fill("M0 2L4.500 5.500V19H-4.500V5.500Z", C.tag) +
              dot([0, 6.3], 1.1, C.strap),
            " rotate(-16)",
          ),
      ),
  );
};

// ---- what hangs on the knob turns around it, so 0 0 is the knob
const hung = (html, C) => put(273, 158, html + dot([0, 0], 4, C.knob));
const ear = (x, y, C) => {
  const s = Math.sign(x);
  return fill(
    `M${f1(x + 1.8 * s)} ${y}C${f1(x + 1.6 * s)} ${f1(y * 0.5)} ${5.2 * s} 1 ${3.6 * s} -2L${1.4 * s} 1C${2.2 * s} 4 ${f1(x - 1.6 * s)} ${f1(y * 0.6)} ${f1(x - 1.8 * s)} ${y}Z`,
    s > 0 ? C.bagD : C.bagL,
  );
};

// the oranges of the closed stall (stall.js), in the same bag
const oranges = (C) => {
  const one = (x, y) =>
    `<ellipse cx="${x}" cy="${y}" rx="7.500" ry="7.300" fill="${C.orange}"/>` +
    fill(
      `M${f1(x - 6.5)} ${y + 3}Q${x + 2} ${y + 3} ${f1(x + 7.3)} ${y - 2}Q${f1(x + 6.5)} ${f1(y + 7.3)} ${x} ${f1(y + 7.3)}Q${f1(x - 4.5)} ${f1(y + 7.3)} ${f1(x - 6.5)} ${y + 3}Z`,
      C.orangeD,
    ) +
    fill(`M${x - 2} ${y - 7}l4.500 -2.500l1.500 3Z`, C.leaf);
  return hung(
    cast("M6 16C18 22 30 38 27 55Q12 66 -10 58Z", C) +
      part(
        "oranges",
        ear(-4.5, 15, C) +
          ear(4.5, 15, C) +
          fill("M-4 16C-16 22 -27 38 -23 54Q0 64 23 54C27 38 16 22 4 16Z", C.bag) +
          fill("M23 54C27 38 16 22 4 16C13 24 19 38 15 57Q20 56 23 54Z", C.bagD) +
          one(-12, 38) +
          one(4, 36) +
          one(-5, 27) +
          one(-14, 51) +
          one(1, 51) +
          one(14, 49) +
          fill(
            "M-19 50C-21 40 -14 29 -7 23C-11 32 -15 40 -15 51ZM17 32C21 37 22 43 21 49C18 43 18 38 17 32Z",
            C.bagL,
          ) +
          box(-5, 13.5, 10, 3.6, 1, C.cord),
      ),
    C,
  );
};

// one mango, its stalk up and its tip down at the left. 0 0 is its middle
const mango = (C) =>
  fill(
    "M4.500 -16.500C14 -16 18.500 -6 14 3C9.500 11.500 -3 16.500 -12.500 14C-16 12.500 -15.500 9 -12.800 6.200C-10 3 -12.500 -1.500 -10 -7.500C-7.500 -13 -1.500 -16.500 4.500 -16.500Z",
    C.mango,
  ) +
  fill(
    "M14 3C9.500 11.500 -3 16.500 -12.500 14C-15 13 -15.300 11 -14.500 9C-4 10.500 8 5.500 14 -6.500C16.500 -3.500 16 -.5 14 3Z",
    C.mangoD,
  ) +
  fill(
    "M-5 -9C-2 -12.500 2 -14 5 -13C1.500 -10.500 -2.500 -6.500 -4.500 -1.500C-7 -1 -7.500 -5.500 -5 -9Z",
    C.mangoL,
  ) +
  fill("M3.500 -16L2.500 -20.500L5 -21L6 -16Z", C.stalk) +
  fill("M3.800 -20C-1 -25.500 -7.500 -25 -10.500 -21.500C-6 -17.500 -.5 -17 3.800 -20Z", C.leaf);

const FILM = "M-11 14Q0 9 11 14C20 27 23.500 48 19 61Q0 67 -19 61C-23.500 48 -20 27 -11 14Z";
// a thin white carrier bag with its two ears over the knob. One sees what is in it: a mango, and under the first one the box with its dinner
const carrier = (C, [x, y], withBox, lean) =>
  part(
    "bag",
    put(
      x,
      y,
      cast(FILM, C).replace("<path ", '<path transform="translate(5 3)" ') +
        (withBox
          ? put(0, 32, mango(C)) +
            fill("M-17 49H17L15 61Q14.800 63 12.500 63H-12.500Q-14.800 63 -15 61Z", C.boxL) +
            fill("M9 49H17L15 61Q14.800 63 12.500 63H7Z", C.boxD) +
            box(-18, 45.5, 36, 4.5, 1.5, C.box) +
            fill("M-8 45.500H-6L-5.600 63H-7.600ZM6 45.500H8L7.600 63H5.600Z", C.check)
          : put(lean, 44, mango(C), ` rotate(${-4 * lean}) scale(${1.1 * lean} 1.1)`)) +
        fill(FILM, C.film, ' opacity=".2"') +
        fill("M-11 14Q0 9 11 14L10.500 17.500Q0 12.500 -10.500 17.500Z", C.bagL, ' opacity=".8"') +
        fill(
          "M-13.500 23C-17.500 33 -19.500 45 -18 56L-14.500 57C-16 45 -14.500 34 -11 24Z",
          C.bagL,
          ' opacity=".75"',
        ) +
        fill(
          "M11 14C20 27 23.500 48 19 61L17.400 61.500C21.500 48 18.500 28 9.500 14.500ZM19 61Q0 67 -19 61L-18.500 59Q0 65 18.500 59Z",
          C.edge,
          ' opacity=".7"',
        ),
    ) +
      ear(x - 9, y + 15, C) +
      ear(x + 9, y + 15, C),
  );
const bags = (places) => (C) =>
  hung(places.map(([at, withBox, lean]) => carrier(C, at, withBox, lean)).join(""), C);

const THINGS = {
  envelope,
  suitcase,
  oranges,
  bag: bags([[[0, 0], true, 1]]),
  "two-bags": bags([
    [[16, 1], false, -1],
    [[-13, 4], true, 1],
  ]),
  "three-bags": bags([
    [[-25, 0], false, 1],
    [[25, 1], false, -1],
    [[0, 6], true, 1],
  ]),
  ...Object.fromEntries(
    Object.entries(atTheDoor).map(([name, thing]) => [name, (_, theme) => thing(theme)]),
  ),
};

export default {
  names: Object.keys(THINGS),
  draw: ({ name, theme }) =>
    `<svg viewBox="0 0 342 262">${THINGS[name](COLOURS[theme], theme)}</svg>`,
};
