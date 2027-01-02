// What the whole street brings her after one line of hers: fans, school books, pots of rice, ice and two plates. 0 0 is where a thing stands.
// Golf's own things have a plaster, as his boxing gloves do.

import {
  C,
  E,
  L,
  P,
  R,
  at,
  board,
  coral,
  coral2,
  cream,
  cream2,
  egg,
  fan,
  inTheme,
  inksOf,
  legs,
  part,
  plate,
  purple,
  purple2,
  red,
  red2,
  steam,
  steel,
  steel2,
  yellow,
  yellow2,
} from "./one-hand.js";

const hues = {
  purple: [purple, purple2],
  coral: [coral, coral2],
  teal: ["#56bcb0", "#2f8a86"],
  yellow: [yellow, yellow2],
  blue: ["#5a9fd6", "#3573ab"],
  tin: [steel, steel2],
};

const plaster = (x, y, turn) =>
  at(x, y, 1, R("#f6d3a8", -7, -2.7, 14, 5.4, 2.7) + R("#dba777", -2.4, -2.7, 4.8, 5.4), turn);

const standingFan = ([front, back], isGolfs) =>
  at(0, 0, 1.5, fan(front, back)) + (isGolfs ? plaster(0, -3, 0) : "");

// a school book of the first class
const book = ([front, back], isGolfs) =>
  part(
    "book",
    0,
    0,
    1,
    R(cream, -15, -51, 35, 49, 2) +
      R(cream2, 17, -49, 3, 45) +
      R(front, -20, -54, 38, 54, 3) +
      R(back, -20, -54, 8, 54, 3) +
      R(cream, -7, -47, 20, 11, 2) +
      L(back, 2.6, "M-3-41.500H9") +
      P(yellow, "M-8-12C-8-28 14-28 14-12Z") +
      L(yellow, 3, "M3-29V-32M-8-24L-10-26M14-24L16-26") +
      R(cream, -8, -12, 22, 3) +
      (isGolfs ? plaster(15, -7, -42) : ""),
    -3,
  );

// so full of rice that its lid does not close any more
const pot = ([front, back], isGolfs) =>
  steam("#ffffff", -18, -45, 0.9) +
  L(back, 5, "M-25-22H-31V-14H-25M25-22H31V-14H25") +
  P(
    "#ffffff",
    "M-24-29C-26-34-22-37-20-36C-21-40-16-42-13-40.500C-11-44-5-44-3-42C0-45 6-45 8-43C12-45 22-41 23-29Z",
  ) +
  P("#dfe8f4", "M8-43C17-42 22-38 23-29H13C14-35 12-39 8-43Z") +
  L(
    "#b9c6d8",
    2,
    "M-17-36L-14.500-37.500M-10-34.500L-7.500-34M-8-39.500L-5.500-40.500M-1-36.500L1.500-35.500M5-38.500L7-39.500M9-34L11-35",
  ) +
  P(front, "M-26-31H26V-6Q26 0 20 0H-20Q-26 0-26-6Z") +
  P(back, "M14-31H26V-6Q26 0 20 0H6Q14-8 14-31Z") +
  R(back, -28, -33, 56, 5, 2.5) +
  part(
    "lid",
    7,
    -42,
    1,
    C(back, 0, -12, 4) + P(front, "M-24 0C-22-13 22-13 24 0Z") + R(back, -25, -2, 50, 4.5, 2.2),
    16,
  ) +
  (isGolfs ? plaster(-5, -14, -20) : "");

const cube = (x, y, turn) =>
  at(x, y, 1, R("#a9d9ea", -8, -8, 16, 16, 2) + R("#ffffff", -8, -8, 11, 11, 2), turn);
// filled to the top, and a little water stands under it already
const bucket = () =>
  E("#a9d9ea", 0, 0, 31, 4) +
  part(
    "bucket",
    0,
    0,
    1,
    cube(-13, -46, -12) +
      cube(13, -46, 14) +
      cube(0, -54, 6) +
      P(red, "M-25-40H25L19 0H-19Z") +
      P(red2, "M12-40H25L19 0H7Q12-16 12-40Z") +
      R(red2, -27, -43, 54, 6, 3) +
      L(steel2, 3, "M-24-37C-22-16 22-16 24-37"),
  );

// loose grains at its foot and green onion in it, so that it is no bun
const friedRice = plate(
  P(
    "#eda64f",
    "M-19-5C-19-9-16-10-15-9C-16-13-12-14-11-13C-10-17-4-18-2-16C0-19 7-18 8-15C11-16 14-13 13-10C16-11 19-9 19-5Z",
  ) +
    P("#c97a2f", "M8-15C11-16 14-13 13-10C16-11 19-9 19-5H10C12-8 11-12 8-15Z") +
    L("#5d9e62", 2.6, "M-13-8L-11-7M-5-9L-3-10.500M4-7.500L6-6.500M12-8L14-7") +
    L(cream, 2.2, "M-9-10.500L-7-11.500M-1-7L1-6M8-11L10-10.500M-16-6.500L-14.500-6") +
    at(0, 1, 1, egg),
);
// nobody puts food on the floor
const plates = () =>
  legs(-40, 40, -18, 0) +
  board(-46, 46, -22) +
  part("plate", -23, -22, 1, friedRice) +
  part("plate", 23, -22, 1, friedRice);

// In the coordinates of the gecko's small wall, see wall.js: under the lamp beside the door, so that the slippers of the Learner stay free
const floor = 251;
const stands = (k, x, wide, drawing) => at(x, floor, 1, E(k.blue[2], 0, 0, wide, 3.6) + drawing);
const one =
  (wide, drawing, x = 224) =>
  (theme) =>
    inTheme(theme, stands(inksOf(theme), x, wide, drawing));
const four = (draw, names, wide) => (theme) =>
  inTheme(
    theme,
    names
      .map((hue, i) => {
        const isGolfs = i === names.length - 1;
        return stands(inksOf(theme), 92 + i * 47, wide, at(0, 0, 0.8, draw(hues[hue], isGolfs)));
      })
      .join(""),
  );

export const atTheDoor = {
  fan: one(20, standingFan(hues.purple, true)),
  "four-fans": four(standingFan, ["coral", "teal", "yellow", "purple"], 16),
  book: one(24, book(hues.blue, true)),
  "four-books": four(book, ["coral", "teal", "purple", "blue"], 19),
  pot: one(32, pot(hues.tin, true)),
  "four-pots": four(
    (hue, isGolfs) => at(0, 0, 0.86, pot(hue, isGolfs)),
    ["coral", "teal", "yellow", "tin"],
    22,
  ),
  "ice-bucket": one(33, bucket()),
  "two-plates": one(44, plates(), 212),
};
