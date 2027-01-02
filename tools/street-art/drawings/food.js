// What somebody ate, or what they say about it. A dish is the one of the Food page, from above on its white plate. The others are made in the same way.
import { readFileSync } from "node:fs";
import {
  C,
  E,
  L,
  P,
  R,
  at,
  inTheme,
  inksOf,
  paper,
  steam,
  steel,
  steel2,
  wall,
  wood,
  wood2,
  yellow,
} from "./one-hand.js";

const white = "#ffffff";
/** The plate is white in both themes, so a dish looks the same by day and in the evening. */
const plateColours = {
  rim: white,
  plate: "#e4eaf3",
  bowl: "#aebdd6",
  spoon: "#a9bad3",
  sprout: "#fffef2",
  sprout2: "#c3c78e",
};

/** The dish of the Food page as it is drawn for a small place, 200 wide. */
function dish(slug) {
  const file = new URL(`../../../apps/web/src/features/food/pictures/${slug}.svg`, import.meta.url);
  const [, small = ""] = /<symbol id="small"[^>]*>(.*?)<\/symbol>/s.exec(
    readFileSync(file, "utf8"),
  );
  return small
    .replace(/var\(--dish-(\w+)\)/g, (_, name) => plateColours[name])
    .replace(/(?<![\d.#a-f])\d{2,3}\.\d+/g, (number) => String(Math.round(Number(number))));
}

const spoon =
  P(white, "M150 58L181 8C185 2 195 7 192 14L164 66Z") +
  at(148, 66, 1, E(plateColours.spoon, 0, 0, 21, 14.5) + E(white, 0, 0, 19.5, 13), -42);
const bowlOf = (soup, edge, inside) =>
  P(plateColours.bowl, "M5 82C5 132 42 172 68 182L69 192H131L132 182C158 172 195 132 195 82Z") +
  L(white, 6, "M23 122C36 150 56 166 74 172M71 190H129") +
  E(white, 100, 82, 95, 72) +
  E(plateColours.bowl, 100, 83, 86, 64) +
  E(soup, 100, 87, 80, 58) +
  L(edge, 5, "M34 108A78 57 0 0 0 66 137") +
  inside +
  spoon;
const chili = (x, y, turn, s = 1) =>
  at(
    x,
    y,
    s,
    P("#e03a2e", "M-26-7C-14-13 14-10 32 7C10 11-16 9-26 5Z") +
      P("#a82318", "M-26 2C-10 5 12 6 32 7C10 12-16 10-26 5Z") +
      L("#ff9182", 3, "M-14-4C-4-6 6-4 14 0") +
      L("#6b8a3e", 6, "M-27-1L-37-6"),
    turn,
  );
const shrimp = (x, y, turn) =>
  at(
    x,
    y,
    1.35,
    P("#f0704e", "M20-10C24-22 36-26 40-18C40-14 36-12 33-11C38-10 44-5 40 0C34 5 24 0 20-5Z") +
      P(
        "#ffb39a",
        "M-25 10C-32-12-12-29 8-25C18-23 25-16 26-8L17-3C13-11 3-13-4-8C-11-3-10 8-4 14C-10 23-22 21-25 10Z",
      ) +
      L("#f0704e", 4.5, "M-21-8L-11-3M-2-24L0-13"),
    turn,
  );
const herb = (x, y, turn) =>
  at(x, y, 1, E("#6b8a3e", -12, 0, 13, 8) + E("#86a650", 12, 0, 16, 10), turn);

const tableSpoon = R(steel2, -2, 0, 4, 30, 2) + E(steel, 0, -5, 5.5, 8);
const fork =
  R(steel2, -2, 0, 4, 30, 2) +
  P(steel, "M-5.500-13H-3V-5H-1.200V-13H1.200V-5H3V-13H5.500V-2Q5.500 3 0 3T-5.500-2Z");

const onTable = (tone) => wall(tone[0]) + R(wood, -60, 70, 292, 7) + R(wood2, -60, 77, 292, 60);
const onPlate = (slug) => (k) => onBlue(k, dish(slug));
/** A dish stands on one colour, 200 wide before it is made smaller. */
const onBlue = (k, drawing) =>
  wall(k.blue[0]) + E(k.blue[1], 53, 47, 41, 40) + at(12.5, 4, 0.395, drawing);

/** What lies in the soup is as flat as the soup. */
const lying = (drawing) => `<g transform="translate(0 8) scale(1 .78)">${drawing}</g>`;
/** The same shrimp soup each time. Only the chilies and the red of the soup say how spicy it is. */
const soup =
  (colour, edge, chilies, size = 0.72) =>
  (k) =>
    onBlue(
      k,
      bowlOf(
        colour,
        edge,
        herb(62, 64, -30) +
          lying(shrimp(88, 92, -12) + shrimp(112, 130, 158)) +
          herb(50, 108, 30) +
          herb(152, 112, -50) +
          chilies.map(([x, y, turn]) => chili(x, y, turn, size)).join(""),
      ),
    );

const pictures = {
  "soup-not-spicy": soup("#faeccb", "#e2c68e", []),
  "soup-a-bit-spicy": soup(
    "#ef9f5c",
    "#c9762f",
    [
      [92, 58, -10],
      [78, 124, 16],
    ],
    1.05,
  ),
  "soup-very-spicy": soup("#e07a42", "#b5502a", [
    [86, 50, -14],
    [122, 56, 24],
    [52, 82, -58],
    [84, 84, 30],
    [124, 92, -20],
    [62, 120, 34],
    [98, 106, -8],
    [104, 134, 10],
    [144, 124, -44],
  ]),
  noodles: onPlate("boat-noodles"),
  "fried-rice": onPlate("khao-pad"),
  "pad-thai": onPlate("pad-thai"),
  "did-not-eat": (k) =>
    wall(k.rose[0]) +
    E(k.rose[1], 53, 47, 30, 29) +
    C(white, 52, 44, 29) +
    C(plateColours.plate, 52, 44, 21) +
    at(13, 36, 1, fork) +
    at(91, 36, 1, tableSpoon),
  "own-dish": (k) =>
    onTable(k.lilac) +
    steam(k.isLight ? k.lilac[2] : "#8f84bd", 47, 17, 0.9) +
    L(steel2, 5, "M17 47H10Q8 47 8 51T12 55H17M87 47H94Q96 47 96 51T92 55H87") +
    P(steel, "M16 40H88V62Q88 70 80 70H24Q16 70 16 62Z") +
    P(steel2, "M68 40H88V62Q88 70 80 70H58Q68 62 68 40Z") +
    P(paper, "M15 37C18 27 36 24 52 24S86 27 89 37Z") +
    P(steel, "M66 24.800C78 26 87 30 89 37H75C74 32 71 28 66 24.800Z") +
    R(steel2, 11, 36, 82, 5, 2.5) +
    R(wood, 45, 19, 14, 6, 3),
  "look-at-your-plate": (k) =>
    onTable(k.leaf) +
    E(white, 52, 67, 46, 6) +
    E(plateColours.bowl, 52, 65.5, 38, 3.5) +
    P("#fffaf0", "M17 65C17 33 87 33 87 65Z") +
    P("#e9dcc2", "M66 43.500C79 47 87 54 87 65H72C74 57 72 49 66 43.500Z") +
    L(
      "#dccba8",
      2,
      "M25 60L29 58M38 62H42M52 60L56 62M33 53L30 51M66 61L70 59M79 60L82 62M78 51L81 54",
    ) +
    P(
      "#e0a95c",
      "M26 50C20 39 37 28 50 31C65 26 87 37 78 49C73 58 62 54 54 57C44 61 31 60 26 50Z",
    ) +
    P(white, "M28 50C22 40 38 30 50 33C64 28 84 38 76 48C72 56 62 52 54 55C44 59 32 58 28 50Z") +
    E(yellow, 51, 41.5, 11, 7.5) +
    L(white, 2.4, "M45 40Q47 37.500 50 37"),
};

export default {
  names: Object.keys(pictures),
  draw: ({ name, theme, width }) =>
    `<svg viewBox="${width === 104 ? "0 0 104 88" : "2.500 0 99 88"}" overflow="visible">${inTheme(theme, pictures[name](inksOf(theme)))}</svg>`,
};
