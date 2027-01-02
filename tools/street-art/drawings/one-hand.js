// What every picture is cut from: the four walls with their strip of ground, the cast of the moving pictures, and the things that come back.
import { still } from "../../../apps/web/src/features/words/moving/still.ts";
import { Ant } from "../../../apps/web/src/features/words/moving/ant.tsx";
import { CatFace } from "../../../apps/web/src/features/words/moving/cat-face.tsx";
import { CatFromBehind } from "../../../apps/web/src/features/words/moving/cat-from-behind.tsx";
import { MouseHead } from "../../../apps/web/src/features/words/moving/hobbies/heads.tsx";
import { Tortoise } from "../../../apps/web/src/features/words/moving/tortoise.tsx";

const walls = {
  light: {
    blue: ["#e0e9f5", "#c9d7ea", "#a3b5d0"],
    leaf: ["#e3eddf", "#cbdcc4", "#a6bf9e"],
    rose: ["#f8e3e2", "#edcbc8", "#d6a5a2"],
    lilac: ["#e9e5f5", "#d5cdea", "#b3a7d3"],
  },
  dark: {
    blue: ["#173e55", "#28566b", "#0f2a3c"],
    leaf: ["#23402f", "#395c44", "#172c20"],
    rose: ["#4b2739", "#6c3d4f", "#331827"],
    lilac: ["#352c57", "#4e4478", "#231c3e"],
  },
};

/** The colours of one theme. Only the place, what is black and what is a lamp change in the evening. */
export const inksOf = (theme) => ({
  ...walls[theme],
  tyre: theme === "light" ? "#1f3350" : "#587093",
  pane: theme === "light" ? "#a9d3e0" : "#ffd98a",
  paneLight: theme === "light" ? "#d3ebf2" : "#ffeab8",
  sea: theme === "light" ? "#7cc4d6" : "#1f6a80",
  sea2: theme === "light" ? "#5aa9c0" : "#174f63",
  sand: theme === "light" ? "#f2e3c2" : "#8a7550",
  isLight: theme === "light",
});

export const red = "#e2583e";
export const red2 = "#b83f2c";
export const coral = "#e9836b";
export const coral2 = "#cf654e";
export const navy = "#35506f";
export const navy2 = "#506e98";
export const cream = "#fdf0d8";
export const cream2 = "#ecd7b0";
export const green = "#2f9a78";
export const green2 = "#237a5f";
export const pink = "#f29aae";
export const pink2 = "#dc7c93";
export const wood = "#c9814a";
export const wood2 = "#a5652f";
export const yellow = "#ffd257";
export const yellow2 = "#e5ad34";
export const steel = "#c3cfe0";
export const steel2 = "#93a2b8";
export const paper = "#eef3fa";
export const purple = "#a08bc4";
export const purple2 = "#7f6aa6";
export const brown = "#d3a368";
export const brown2 = "#b98548";
export const coat = "#f0b368";
export const coat2 = "#d9924a";
export const P = (fill, d) => `<path fill="${fill}" d="${d}"/>`;
export const L = (stroke, width, d) =>
  `<path fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;
export const R = (fill, x, y, width, height, r = 0) =>
  `<rect fill="${fill}" x="${x}" y="${y}" width="${width}" height="${height}"${r === 0 ? "" : ` rx="${r}"`}/>`;
export const C = (fill, x, y, r) => `<circle fill="${fill}" cx="${x}" cy="${y}" r="${r}"/>`;
export const E = (fill, x, y, rx, ry) =>
  `<ellipse fill="${fill}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`;
/** Puts a drawing down with its own 0,0 at a point. */
export const at = (x, y, s, drawing, turn = 0) =>
  `<g transform="translate(${x} ${y})${turn === 0 ? "" : ` rotate(${turn})`}${s === 1 ? "" : ` scale(${s})`}">${drawing}</g>`;
/** The same, looking the other way. */
export const flipped = (x, y, s, drawing) =>
  `<g transform="translate(${x} ${y}) scale(${-s} ${s})">${drawing}</g>`;

/** One colour behind everything. It goes on outside of the picture, for a place with another shape. */
export const wall = (colour) => R(colour, -60, -80, 292, 292);
/** A strip from `top` down to the end. */
export const ground = (colour, top) => R(colour, -60, top, 292, 212 - top);
/** A plain wall and one strip of ground that begins at `floor`. */
export const place = ([back, strip], floor) => wall(back) + ground(strip, floor);

const face = still(CatFace);
export const cat = {
  face,
  asleep: face
    .replace(/<circle[^>]*#(?:33201c|ffffff)"[^>]*\/>/g, "")
    .concat(L("#33201c", 2.2, "M-12-2C-10 1-7 1-5-2M5-2C7 1 10 1 12-2")),
  fromBehind: still(CatFromBehind),
  /** It lies on a line, 92 wide, with its head at the left. */
  loaf: (head) =>
    P(coat, "M-34 0C-37-26-8-33 14-31C38-29 50-17 50 0Z") +
    L(coat2, 3, "M12-30C13-26 12-23 10-20M24-28C25-24 24-21 22-18M35-23C36-20 35-17 33-15") +
    L(coat2, 7, "M48-4C58 0 42 1 18-1") +
    at(-24, -17, 1, head) +
    E(coat, -35, -2, 7, 4.5) +
    E(coat, -10, -2, 7, 4.5),
};
export const ant = still(Ant);
export const tortoise = still(Tortoise);
export const mouseHead = still(MouseHead);

export const wheel = (k, x, y, r) =>
  C(k.tyre, x, y, r) + C(steel, x, y, r * 0.55) + C(k.tyre, x, y, r * 0.18);
export const steam = (colour, x, y, s = 1) =>
  at(x, y, s, L(colour, 3.2, "M0 0Q-4-5 0-10T0-19M9 0Q5-5 9-10T9-19"));
/** Iced coffee in a clear cup with a flat lid. It stands on 0,0, 22 wide and 52 high. */
export const coffee =
  L(coral, 3.4, "M3-34L7-52") +
  P(paper, "M-11-36H11L8-1Q8 0 6 0H-6Q-8 0-8-1Z") +
  P("#a8683f", "M-9.600-26H9.600L8.400-13Q4-9 0-13T-8.400-13Z") +
  P("#f3dfc2", "M-8.400-13Q-4-17 0-13T8.400-13L7.300-2H-7.300Z") +
  R("#ffffff", -8, -31, 7, 7, 1.5) +
  R("#dfe8f4", 0.5, -29, 7, 7, 1.5) +
  R(steel, -13, -39, 26, 4, 2);
export const bowl = (front = pink, filling = cream) =>
  P(filling, "M-10-9C-8-14-3-14 0-12C3-15 8-14 10-9Z") +
  P(front, "M-12-9H12C11-3 7 0 4 0H-4C-7 0-11-3-12-9Z");
/** The green and white umbrella of the stall. The foot of its pole is 0,0, and its rim is 100 wide at -24. */
export const umbrella =
  R(steel2, -2, -28, 4, 28) +
  P(green, "M-50-24C-46-48-24-58 0-58S46-48 50-24Z") +
  P(cream, "M-30-24C-28-44-14-57 0-58C14-57 28-44 30-24H10C10-38 6-52 0-58C-6-52-10-38-10-24Z") +
  P(green2, "M0-58C24-58 46-48 50-24H30C28-44 14-57 0-58Z") +
  C(green2, 0, -59, 2.6);
export const wok =
  P("#eda64f", "M-15-12C-14-22-6-25 1-23C9-26 16-20 15-12Z") +
  L("#c97a2f", 2, "M-9-13C-8-19-1-20 1-14M3-13C4-19 10-19 11-13") +
  C("#7f9d42", -3, -19, 2.4) +
  C("#7f9d42", 7, -19, 2) +
  P(navy, "M-20-13H20C18-4 10 0 0 0S-18-4-20-13Z") +
  P("#263b55", "M8-13H20C18-4 10 0 0 0C6-3 9-7 8-13Z");
export const cabinet =
  R("#a9d3e0", -13, -24, 26, 24, 3) +
  R("#e4ebf5", -13, -24, 26, 4, 2) +
  C("#7f9d42", -5, -6, 5.5) +
  C(red, 5, -6, 5.5) +
  R(steel2, -13, -3, 26, 3, 1);
/** The steel cart. The middle of its top is 0,0. */
export const cart = (k, width = 78) =>
  R(steel, -width / 2, 6, width, 26, 3) +
  R(steel2, -width / 2, 20, width, 12, 3) +
  R("#e4ebf5", -width / 2 - 4, 0, width + 8, 7, 3) +
  wheel(k, -width * 0.28, 31, 7) +
  wheel(k, width * 0.28, 31, 7);
export const egg =
  P("#ffffff", "M-12-14C-13-19-5-21 0-20C6-22 14-18 12-14C9-10-8-10-12-14Z") +
  E(yellow, 0, -17, 4.5, 3);
const broccoli = (x, y, size) =>
  at(
    x,
    y,
    size,
    L("#a9c47d", 5, "M0 0V-6") +
      C("#6b8a3e", 5, -10, 5.5) +
      C("#86b063", -5, -9, 5.5) +
      C("#86b063", 0, -13, 6),
  );
const carrots = [
  [13, 21, 4],
  [18, 25, -3],
  [23, 22, 3],
]
  .map(([x, high, turn]) =>
    at(
      x,
      -3,
      1,
      R("#f0973c", -2.3, -high, 4.6, high, 1.6) + R("#dc7f2a", 0.7, -high, 1.6, high, 0.8),
      turn,
    ),
  )
  .join("");
const rice =
  P("#fffaf0", "M-25-5V-12C-25-23-4-23-4-12V-5Q-4-3-6-3H-23Q-25-3-25-5Z") +
  P("#e6dcc6", "M-9-18.500Q-4-17-4-12V-7H-6Q-5-13-9-18.500Z");
const lunchFood = rice + broccoli(2, -3, 1) + broccoli(7, -6, 0.8) + carrots;
const glassBox = (inside) =>
  R("#d3ebf2", -27, -31, 54, 31, 6) +
  inside +
  R("#a9d3e0", -27, -4, 54, 4, 2) +
  P("#ffffff", "M-24.500-25H-22V-9Q-22-7-23.200-7T-24.500-9Z");
/** Ploy's lunch: a glass box with its lid on, so that the food is in sight. It stands on 0,0, 60 wide and 38 high. */
export const lunch =
  glassBox(lunchFood + at(-9, -8, 0.8, egg)) +
  R(coral, -28.5, -38, 57, 9, 3.5) +
  P(coral2, "M15-38H25Q28.500-38 28.500-34.500V-32.500Q28.500-29 25-29H11Q15-33 15-38Z") +
  R(coral2, -30, -35, 6, 12, 2) +
  R(coral2, 24, -35, 6, 12, 2);
const lidBehind = at(
  21,
  -1,
  1,
  R(coral2, -12, -50, 30, 50, 6) +
    R(coral, -14, -50, 29, 50, 6) +
    R("#f4ab98", -9.5, -45.5, 20, 41, 4),
  9,
);
const rim = R("#f1f8fb", -28.5, -33, 57, 4, 2);
// its handle goes up from 0, and its bowl lies below
const bigSpoon =
  P(steel2, "M-1.700 0L-3-32Q-3-35 0-35T3-32L1.700 0Z") +
  E(steel, 0, 6, 6, 9) +
  E("#dfe6f0", -1.5, 5, 2, 5);
/** Where it stands on Ploy's desk. A bag of mango has room on both sides of it. */
export const lunchPlace = [73, 90, 0.84];
/** The same box without its lid, full and with a spoon in it. `behind` is the colour of the wall, where the lid was. */
export const openLunch = (behind) =>
  R(behind, -30.5, -39, 61, 20, 0) +
  lidBehind +
  at(-3, -24, 1, bigSpoon, -16) +
  glassBox("") +
  rim +
  `<g transform="scale(1 1.34)">${lunchFood}</g>` +
  R("#a9d3e0", -27, -4, 54, 4, 2) +
  at(-9, -16, 0.9, egg);
/** The same box when she has eaten: a few grains of rice, and the spoon. */
export const eatenLunch = (behind) =>
  R(behind, -30.5, -39, 61, 20, 0) +
  lidBehind +
  glassBox(
    at(-7, -17, 1, bigSpoon, 40) +
      P("#fffaf0", "M-20-4Q-19-7-16-6T-11-4ZM12-4Q14-7 16-5.500T20-4Z") +
      E("#fffaf0", 4, -5.5, 2, 1.1),
  ) +
  rim;
export const helmet =
  P(yellow, "M-17 1C-19-18-6-25 4-24S22-12 19-5C8-8-2-8-6 1Z") +
  P(yellow2, "M7-23.500C18-20 21-11 19-5L9-7.500C12-13 11-19 7-23.500Z");
/** The motorbike from the side, its nose to the right. Its wheels stand on 0, from -51 to 53. */
export const motorbike = (k) =>
  wheel(k, -36, -15, 15) +
  wheel(k, 38, -15, 15) +
  L(steel2, 5, "M38-15L26-52L20-62") +
  L(k.tyre, 4.5, "M17-61L29-66") +
  L(k.tyre, 2.6, "M27-65L36-78") +
  C(k.tyre, 38, -82, 7) +
  P(
    red,
    "M30-54L18-54C16-38 12-24 4-20H-22C-30-20-32-30-40-34C-48-38-54-36-54-40C-46-46-20-46-10-38C0-30 8-34 12-48Z",
  ) +
  P(red2, "M30-54L24-54C22-34 16-16 4-14H-22C-26-14-26-20-22-20H4C12-24 16-38 18-54Z") +
  P(red, "M22-30C36-36 50-30 54-18L48-18C44-26 32-28 24-24Z") +
  P(
    k.isLight ? navy : k.tyre,
    "M-46-45C-46-50-40-51-34-50L-8-46C-4-45-4-40-8-40C-20-44-34-46-46-45Z",
  );
/** The head of the tortoise with its helmet, when it rides. */
export const riderHead =
  L("#c9c27a", 15, "M-26 24C-12 24-12 12-4 6") +
  E("#c9c27a", 2, 2, 17, 14) +
  C("#33201c", 8, 1, 3.6) +
  C("#ffffff", 9.3, -0.4, 1.2) +
  L("#6b6535", 2, "M9 9Q13 10 15 7") +
  helmet;
export const tortoiseShell =
  P("#7f9d5a", "M-26-9C-26-30-13-36-2-36S22-30 22-9Z") +
  P("#5f7a40", "M-26-9H22V-7Q22-5 19-5H-23Q-26-5-26-7Z") +
  P("#9ab872", "M-10-11L-14-21L-6-30H3L10-21L6-11Z");
/** A brown box with a strip of tape. It stands on 0,0. */
export const box = (width, height) =>
  R(brown, -width / 2, -height, width, height, 2) +
  P(
    brown2,
    `M${width * 0.28} ${-height}H${width / 2 - 2}Q${width / 2} ${-height} ${width / 2} ${2 - height}V-2Q${width / 2} 0 ${width / 2 - 2} 0H${width * 0.28}Z`,
  ) +
  R(cream2, -3, -height, 6, height * 0.45) +
  R("#ffffff", -width / 2 + 3, -8, 8, 5, 1);

/** A part that the story may move. Its own 0,0 is where it stands or turns, and the group around it holds its place. */
export const part = (name, x, y, s, drawing, turn = 0) =>
  at(x, y, s, `<g data-part="${name}">${drawing}</g>`, turn);
/** A board from `x` to `right` with its darker edge. Things stand on `top`. */
export const board = (x, right, top, front = wood, edge = wood2) =>
  R(front, x, top, right - x, 6, 2) + R(edge, x, top + 4, right - x, 3, 1.5);
export const legs = (x, right, top, floor, colour = wood2) =>
  R(colour, x, top, 5, floor - top, 1) + R(colour, right - 5, top, 5, floor - top, 1);
/** The blue plastic stool. It stands on 0,0, 30 wide, and its seat is at -22. */
export const stool = (front = "#4a8fd0", back = "#2f6fb0") =>
  L(back, 5, "M-13-2L-10-18M13-2L10-18") + R(front, -15, -22, 30, 6, 3) + L(back, 3.4, "M-11-9H11");
export const drop = P("#5fb0e5", "M0-8C5-2 5 4 0 4S-5-2 0-8Z");
export const bucket = (front = red, back = red2) =>
  P("#a9d9ea", "M-15-24H15L14-19H-14Z") +
  P(front, "M-16-22H16L12 0H-12Z") +
  P(back, "M7-22H16L12 0H4Q8-10 7-22Z") +
  R(back, -17.5, -25, 35, 4.5, 2.2);
/** A plate from the side with something on it. It stands on 0,0, 44 wide. */
export const plate = (food = "") =>
  food + P("#ffffff", "M-22-5H22L14 0H-14Z") + P("#ccd6e6", "M9-5H22L14 0H5Z");
/** A mound on a plate: rice, or what was cooked. */
export const mound = (front, back) =>
  P(front, "M-16-5C-16-20 16-20 16-5Z") +
  P(back, "M6-15.300C12-14 16-10 16-5H8C9-9 8-12 6-15.300Z");
export const chili = (turn, x = 0, y = 0) =>
  at(
    x,
    y,
    1,
    P(red, "M-9-2C-4-5 5-4 11 3C3 4-6 3-9 1Z") + L("#6b8a3e", 2.2, "M-9-.500L-13-2"),
    turn,
  );
/** A glass with a straw. It stands on 0,0, 18 wide and 40 high. */
export const glass = (drink, straw, flower = "") =>
  L(straw, 2.8, "M2-20L6-41") +
  P("#eef3fa", "M-9-30H9L7 0H-7Z") +
  P(drink, "M-8.400-22H8.400L7 0H-7Z") +
  R("#ffffff", -5, -25, 5, 5, 1) +
  flower;
/** A glove without the plaster, for the other hand of Golf. It stands on its laced cuff, 40 wide. */
export const otherGlove =
  P(red, "M-10-10C-15-22-14-42 4-43C19-43 22-26 14-10Z") +
  P(red2, "M10-42C20-38 21-25 14-10H4C11-20 14-32 10-42Z") +
  P(red, "M-8-13C-20-13-23-22-20-29C-18-34-10-33-10-26C-10-22-6-22-5-19C-4-15-5-13-8-13Z") +
  R(paper, -11, -12, 26, 12, 2.5) +
  L(steel2, 1.6, "M-2-10L6-2M6-10L-2-2");
/** The glove of Golf with his plaster. */
export const glove =
  otherGlove +
  at(3, -33, 1, R("#f6d3a8", -6, -2.2, 12, 4.4, 2.2) + R("#dba777", -2, -2.2, 4, 4.4), -24);
/** A car from the side, its nose to the right. Its wheels stand on 2, 62 wide. */
export const car = (k, front, back) =>
  P(front, "M-20-15C-16-27-10-29-4-29H8C15-29 19-23 23-15Z") +
  P(k.pane, "M-14-16C-11-24-9-25-3-25H0V-16ZM4-25H8C12-25 15-21 17-16H4Z") +
  R(front, -31, -17, 62, 13, 4) +
  R(back, -31, -10, 62, 6, 3) +
  R(yellow, 27, -14, 4, 4, 1) +
  wheel(k, -18, -4, 6) +
  wheel(k, 18, -4, 6);
/** A small fan that stands on 0,0, 28 wide and 46 high. */
export const fan = (front, back) =>
  R(back, -1.8, -20, 3.6, 18) +
  R(back, -9, -3.5, 18, 3.5, 1.7) +
  C(front, 0, -32, 14) +
  C("#ffffff", 0, -32, 11) +
  part(
    "blades",
    0,
    -32,
    1,
    P(
      front,
      "M0 0C-7-3-8-9-2-10C3-9 2-3 0 0ZM0 0C6-4 11-1 9 4C6 7 2 3 0 0ZM0 0C1 7-4 11-8 7C-8 2-3 1 0 0Z",
    ) + C(back, 0, 0, 2.6),
  );
/** A closed umbrella that hangs by its handle from 0,0, 50 long. */
export const shutUmbrella = (front, back) =>
  L(wood2, 2.6, "M0 12V3C0-3 8-3 8 3") +
  P(front, "M-1.500 10H1.500L6 38L0 50L-6 38Z") +
  P(back, "M0 10H1.500L6 38L0 50Z") +
  R(cream, -5, 27, 10, 3.5, 1);
export const pineapple =
  P("#86b063", "M0-20C-8-21-10-26-10-30L-4-27L0-33L4-27L10-30C10-26 8-21 0-20Z") +
  E(yellow, 0, -10, 9, 10.5) +
  L("#c98a2e", 1.7, "M-6.500-17L6.500-4M-6.500-4L6.500-17");
/** The brown box with its string. It stands on 0,0, 30 wide. */
export const parcel = (more = "") =>
  R(brown, -15, -21, 30, 21, 1.5) +
  P(brown2, "M7-21H13.500Q15-21 15-19.500V-1.500Q15 0 13.500 0H7Z") +
  L(cream, 2, "M-15-11H15M-2-21V0") +
  L(cream, 2, "M-2-21C-9-28-12-22-2-21C8-28 10-22-2-21") +
  more;
export const slippers = (front) =>
  [-5, 5]
    .map((x) => E(front, x, 0, 4, 6) + L(cream, 1.5, `M${x - 2.3}-.500L${x}-3.500L${x + 2.3}-.500`))
    .join("");
/** The bike basket. Its rim is 0,0 and it is 28 wide. What lies in it is drawn before it. */
export const basket = (k) =>
  P(k.tyre, "M-14 0H14L10 18H-10Z") +
  L(steel2, 1.6, "M-12 6H12M-11 12H11M-5 1V17M5 1V17") +
  R(k.tyre, -15.5, -2, 31, 4, 2);
/** A helmet that lies on something and looks to the left. It lies on 0,0, 38 wide. */
export const lyingHelmet = (front = yellow, back = yellow2) =>
  P(front, "M-18-12C-20-29-9-37 2-37C15-37 20-27 20-13C20-4 17 0 12 0H-9C-15 0-17-4-18-12Z") +
  P(back, "M4-37C15-36 20-27 20-13C20-4 17 0 12 0H2C12-5 14-27 4-37Z") +
  P(navy, "M-18-26H-4C2-26 4-22 4-17C4-12 1-8-4-8H-16.500C-19.500-13-19.500-21-18-26Z") +
  P("#8ec4da", "M-17-23H-5C-1-23 1-20.500 1-17S-1-11-5-11H-16C-18-15-18-19-17-23Z") +
  P("#ffffff", "M-13-23H-9L-12-11H-15.500Z");
/** Soup from the side: a little of it stands over the rim. */
export const soup =
  P("#e8925a", "M-10-9C-8-12.500 8-12.500 10-9Z") +
  P(coral, "M-6-10C-7-15-1-16 0-12L-2-11C-3-13-4-12-4-10Z") +
  P("#7f9d42", "M2-10.500C2-14 6-15 8-13C7-11 5-10 2-10.500Z") +
  bowl(pink, "#e8925a").slice(bowl(pink, "#e8925a").indexOf("/>") + 2);
export const lampOf = (k) =>
  R(k.isLight ? navy : "#587093", -1.5, -100, 3, 102) +
  P(yellow, "M-7 11H7C7 16-7 16-7 11Z") +
  P(k.isLight ? navy : "#587093", "M-15 11C-15 1-8-3 0-3S15 1 15 11Z");

/** A yellow, a green or a brown of the cast that looks like the colour of a tone in one theme is a little different there. */
const unlikeTones = {
  light: {
    "#5d9e62": "#65a66a",
    "#7a4a33": "#7e4e3b",
    "#68874a": "#6c874a",
    "#5f7a40": "#637a40",
    "#4f9a55": "#57a259",
    "#a46bb8": "#a46fc0",
    "#6d4a30": "#694a30",
    "#87492a": "#975136",
    "#8a5a3a": "#8e5e3e",
    "#237a5f": "#237e67",
    "#7a4f30": "#7a5338",
    "#8a4b32": "#8e4f3a",
    "#5b7a52": "#5f7a52",
    "#7d5238": "#81563c",
    "#4c7a34": "#5c7e30",
  },
  dark: {
    "#f0ac3a": "#ffdd73",
    "#d98a2b": "#eda257",
    "#ffd257": "#ffda5f",
    "#ffb347": "#ffa357",
    "#f0b234": "#ffdd73",
    "#fbd04e": "#fbd856",
    "#f4c23c": "#ffdd73",
    "#a46bb8": "#9c67b4",
    "#f0973c": "#ec8f38",
    "#e5ad34": "#eda257",
    "#e8b534": "#eda257",
    "#fbd65c": "#ffda60",
    "#d99a1e": "#eda257",
    "#e8a92c": "#eda257",
    "#f4b52e": "#ffdd73",
    "#f5a81c": "#fd9804",
    "#f0a63c": "#dc8a30",
    "#93cc78": "#97cc74",
    "#a5d989": "#a9d985",
    "#dda24a": "#d59e4a",
    "#f3c063": "#f3c46b",
    "#e59a4a": "#e59a4e",
    "#eda64f": "#eda257",
    "#ffb938": "#ffdd73",
    "#ee8f2a": "#eda257",
  },
};

/** The drawing as it is shown in this theme, far enough from every tone. */
export const inTheme = (theme, drawing) =>
  drawing.replace(/#[0-9a-f]{6}/g, (colour) => unlikeTones[theme][colour] ?? colour);
