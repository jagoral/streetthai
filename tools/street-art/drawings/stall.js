// The stall of Bpâa Noi at the corner. Her thing is the green and white umbrella, mended with a piece of towel.
import {
  C,
  L,
  P,
  R,
  at,
  board,
  bowl,
  bucket,
  cabinet,
  cart,
  cream,
  drop,
  egg,
  green,
  green2,
  lyingHelmet,
  lampOf,
  mound,
  part,
  pink,
  pink2,
  plate,
  soup,
  steam,
  steel,
  steel2,
  stool,
  umbrella,
  wok,
} from "./one-hand.js";
import { group, room } from "./scene.js";

const patch = R(pink, -5, -5, 10, 10, 1) + P("#ffffff", "M-3-5H-1V5H-3ZM1.500-5H3.500V5H1.500Z");
/** Its foot is 0,0 and its rim is 100 wide at -24. `pole` is how far it goes down below that. */
const mended = (pole) => R(steel2, -2, -6, 4, pole) + umbrella + at(-18, -38, 1, patch, -14);
const towelStool =
  stool() +
  P(pink, "M-15-24H15L17-7H-17Z") +
  P("#ffffff", "M-10.500-24H-6.500L-7.500-7H-12ZM-2-24H2V-7H-2ZM6.500-24H10.500L12-7H7.500Z");
const orange = C("#f0973c", 0, 0, 5) + L("#86b063", 1.8, "M0-5L2-7");

export default group({
  stall: (k) =>
    room(k.rose, 88, [54, 99, 46], [134, 103, 24]) +
    part("umbrella", 52, 62, 1, mended(4)) +
    part("cabinet", 29, 65, 1, cabinet) +
    part("wok", 57, 65, 0.9, wok) +
    part("cart", 52, 64, 1, cart(k)) +
    part("bowl", 80, 64, 0.82, bowl()) +
    part("steam", 77, 51, 0.5, steam(k.isLight ? "#ffffff" : "#b98aa0", 0, 0)) +
    part("stool", 134, 104, 1.15, stool()),
  rain: (k) =>
    room(k.blue, 88, [62, 102, 30], [126, 102, 20]) +
    P(
      k.isLight ? "#8b9cb8" : "#587093",
      "M-60-80H232V4C214 14 200 4 184 8C170 16 156 6 142 8C126 16 112 4 96 8C80 16 66 4 50 8C34 16 18 4 4 8C-14 14-40 6-60 8Z",
    ) +
    [
      [6, 32],
      [20, 58],
      [4, 84],
      [150, 30],
      [160, 58],
      [146, 78],
    ]
      .map(([x, y]) => at(x, y, 0.9, drop))
      .join("") +
    R(steel2, 74.5, 50, 5, 53) +
    at(77, 75, 1.25, umbrella + at(-18, -38, 1, patch, -14)) +
    part("stool", 46, 102, 0.95, stool()) +
    part("drop", 111, 62, 1.2, drop) +
    part("bucket", 111, 102, 1, bucket()),
  closed: (k) =>
    room(k.rose, 88, [112, 100, 46], [30, 102, 17], [60, 102, 9]) +
    at(142, 0, 1, lampOf(k)) +
    at(30, 86, 0.95, stool()) +
    at(30, 94, 0.95, stool()) +
    part("stools", 30, 102, 0.95, stool()) +
    R(steel2, 58.3, 24, 3.4, 78) +
    P(green, "M58 22H62L70 78L60 84L50 78Z") +
    P(cream, "M59 22H61L64 80L60 84L56 80Z") +
    P(green2, "M61 22H62L70 78L64 81Z") +
    R(pink, 52.5, 56, 15, 5, 2) +
    at(112, 62, 1, cart(k)) +
    P(
      "#f2f5fb",
      "M70 92C69 76 72 58 76 56H148C153 58 156 76 155 92L146 88L136 93L125 88L113 93L101 88L90 93L80 88Z",
    ) +
    P(
      "#7fa9d6",
      "M84 56H94L91 92L80 88ZM106 56H116L117 91L113 93L104 89ZM128 56H138L143 89L136 93L128 90Z",
    ) +
    part(
      "oranges",
      118,
      56,
      1,
      at(-7, -5, 1, orange) + at(4, -5, 1, orange) + at(-1, -13, 1, orange),
    ),
  dinner: (k) =>
    room(k.rose, 84, [20, 106, 20], [62, 106, 20], [132, 106, 20]) +
    R(steel2, 96.7, 30, 4.6, 74) +
    at(99, 38, 1.15, umbrella + at(-18, -38, 1, patch, -14)) +
    part("rice", 12, 63, 0.95, plate(mound("#fffaf0", "#e6dcc6") + egg)) +
    steam(k.isLight ? "#ffffff" : "#b98aa0", 38, 36, 0.7) +
    part("soup", 42, 63, 1.25, soup) +
    part(
      "water",
      73,
      63,
      0.9,
      P("#d3ebf2", "M-6-20H6L5 0H-5Z") + P("#a9d3e0", "M-5.600-13H5.600L5 0H-5Z"),
    ) +
    part(
      "empty-bowl",
      91,
      63,
      1,
      L(steel, 2.4, "M2-7L13-17") +
        P("#a9c8e6", "M-12-9H12C11-3 7 0 4 0H-4C-7 0-11-3-12-9Z") +
        P("#7fa9d6", "M5-9H12C11-3 7 0 4 0H0C4-2 6-5 5-9Z"),
    ) +
    board(-60, 232, 62, "#5b9bd0", "#3f7fb8") +
    at(20, 106, 1.05, stool(pink, pink2)) +
    part("towel-stool", 62, 106, 1.05, towelStool) +
    part("stool", 132, 106, 1.05, stool()) +
    part("helmet", 132, 82, 0.9, lyingHelmet()),
  salt: (k) =>
    room(k.blue, 72) +
    part("soup", 34, 74, 2.3, soup) +
    steam("#ffffff", 28, 30, 1) +
    part(
      "salt",
      146,
      74,
      1,
      R("#f6fafe", -17, -40, 34, 40, 5) +
        R("#dfe8f4", 5, -40, 12, 40, 5) +
        R("#ffffff", -14, -26, 20, 23, 3) +
        R(pink, -18.5, -48, 37, 10, 3) +
        R("#ffffff", -18.5, -44.5, 37, 2.5),
    ) +
    board(-60, 232, 73) +
    part(
      "spoon",
      92,
      63,
      1,
      L(steel2, 5, "M14-4L36-38") +
        P("#ffffff", "M-20-7C-14-16-4-15 1-7Z") +
        P(steel, "M-26-8H18C18 4 6 9-4 9S-26 4-26-8Z") +
        P(steel2, "M6-8H18C18 4 6 9-4 9C4 4 8-1 6-8Z"),
    ),
});
