// What may stand or hang on the small wall of the gecko, each on no ground, in the coordinates of that wall (342 x 262).
// The app lays them over the wall, also two at a time, so none of them comes near the gecko.
// The wall, in gecko.js: the lamp hangs at 204, the floor begins at 238, the door goes from 257 to the edge, its knob is at 273 158.

import { threeOnKnob } from "../../../apps/web/src/features/acts/door-bags.ts";
import { MangoBag } from "../../../apps/web/src/features/acts/mango-bag.tsx";
import { still } from "../../../apps/web/src/features/words/moving/still.ts";
import { blob } from "./gecko.js";
import { onTheFloor } from "./floor.js";
import { atTheDoor } from "./gifts.js";
import {
  C,
  E,
  L,
  P,
  R,
  at,
  coral,
  cream,
  cream2,
  inTheme,
  inksOf,
  part,
  red,
  wood,
  wood2,
  yellow,
} from "./one-hand.js";
import { emptyBag, mothInBag } from "./trouble.js";

// the same bag that goes over Ploy's desk; `inTheme` gives it its colours of the evening
const mangoBag = still(MangoBag);

// ---- the envelope leans on the skirting, sealed with the foot of the gecko
const seal = blob(
  Array.from({ length: 16 }, (_, i) => {
    const t = (i / 16) * 2 * Math.PI,
      r = i % 2 ? 11 : 9.5;
    return [Math.cos(t) * r, Math.sin(t) * r];
  }),
);
const toes = [-64, -32, 0, 32, 64].map((a) => at(0, 2, 1, E(cream, 0, -5.4, 1.5, 2.6), a)).join("");
const envelope = (theme) =>
  E(inksOf(theme).blue[2], 142, 232.5, 35, 3.6) +
  part(
    "envelope",
    142,
    208,
    1,
    R(cream, -36, -25, 72, 50, 3) +
      P(cream2, "M-35 23.500L-4-2H4L35 23.500Q34 25 32 25H-32Q-34 25-35 23.500Z") +
      P("#d9bf92", "M-36-22Q-36-25-33-25H33Q36-25 36-22L5 7Q0 11-5 7Z") +
      P("#ffffff", "M-36-22Q-36-25-33-25H33Q36-25 36-22L5 3Q0 7-5 3Z") +
      at(0, 4, 1, P(red, seal) + C(cream, 0, 3, 2.6) + toes),
    -3,
  );

// ---- an old suitcase beside the door
const strap = (x) => R("#6e3b3c", x, -54, 8, 54) + R(yellow, x - 2, -36, 12, 10, 2);
const suitcase = (theme) =>
  E(inksOf(theme).blue[2], 222, 251, 45, 3.6) +
  part(
    "suitcase",
    222,
    251,
    1,
    L("#6e3b3c", 5, "M-11-54V-60Q-11-64-7-64H7Q11-64 11-60V-54") +
      R(wood, -42, -54, 84, 54, 8) +
      P(wood2, "M24-54H34Q42-54 42-46V-8Q42 0 34 0H16Q24-10 24-54Z") +
      strap(-28) +
      strap(20) +
      at(9, -57, 1, P(cream, "M0 0L6 5V20H-6V5Z") + C("#6e3b3c", 0, 6, 1.8), -14),
  );

// ---- what hangs on the knob turns around it, so 0 0 is the knob
const knobs = { light: "#ffd76a", dark: "#e9c874" };
const hung = (theme, html) => at(273, 158, 1, html + C(knobs[theme], 0, 0, 4));

const orange = ([x, y]) =>
  C("#f0973c", x, y, 9.5) +
  P(
    "#e07a2c",
    `M${x + 4} ${y - 8.6}A9.500 9.500 0 0 1 ${x - 4} ${y + 8.6}Q${x + 6} ${y + 4} ${x + 4} ${y - 8.6}Z`,
  ) +
  P(
    "#5ea845",
    `M${x - 1} ${y - 8}C${x} ${y - 13} ${x + 6} ${y - 13} ${x + 8} ${y - 11}C${x + 6} ${y - 8} ${x + 2} ${y - 7} ${x - 1} ${y - 8}Z`,
  );
const oranges = (theme) =>
  hung(
    theme,
    inTheme(
      theme,
      L("#a3bfd8", 2.6, "M-4 17L0 0L4 17") +
        part(
          "oranges",
          0,
          0,
          1,
          P("#d3ebf2", "M-5 15H5C7 25 27 33 27 54Q27 66 17 66H-17Q-27 66-27 54C-27 33-7 25-5 15Z") +
            [
              [0, 34],
              [-14, 47],
              [13, 46],
              [-9, 57],
              [9, 56],
            ]
              .map(orange)
              .join("") +
            R(red, -7, 14, 14, 5, 2.5),
        ),
    ),
  );

// the tied bag of mango that the talk puts on a desk, here on a loop over the knob. 0 0 is the knob
const dinner =
  R(cream, -16, -15, 32, 13, 2) + R(cream2, 7, -15, 9, 13, 2) + R(coral, -18, -18, 36, 5, 2);
const bagOnLoop = ([x, y], inside = "") =>
  L("#a3bfd8", 2.6, `M${x - 3} ${y + 13}L0 0L${x + 3} ${y + 13}`) +
  part("bag", 0, 0, 1, at(x, y + 62, 0.85, mangoBag + inside));
const bags = (places) => (theme) =>
  hung(theme, inTheme(theme, places.map((place) => bagOnLoop(...place)).join("")));

const THINGS = {
  envelope: (theme) => inTheme(theme, envelope(theme)),
  suitcase: (theme) => inTheme(theme, suitcase(theme)),
  oranges,
  bag: bags([[[0, 0], dinner]]),
  "two-bags": bags([[[17, 0]], [[-16, 3], dinner]]),
  "three-bags": bags(threeOnKnob.map((place) => [place])),
  ...atTheDoor,
  "empty-bag": emptyBag,
  "moth-in-bag": mothInBag,
  ...onTheFloor,
};

export default {
  names: Object.keys(THINGS),
  draw: ({ name, theme }) => `<svg viewBox="0 0 342 262">${THINGS[name](theme)}</svg>`,
};
