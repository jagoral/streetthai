// Trips: the market of the pineapple seller, the sea, the north, and the bus station.
import {
  C,
  E,
  L,
  P,
  R,
  at,
  board,
  coffee,
  coral,
  cream,
  green,
  green2,
  legs,
  navy,
  navy2,
  part,
  pineapple,
  pink,
  red,
  red2,
  steel2,
  wall,
  wheel,
  yellow,
  yellow2,
  ground,
} from "./one-hand.js";
import { group, room } from "./scene.js";

/** The little pineapple pie in its bag. It stands on 0,0, 20 wide. */
export const pie =
  P("#ffffff", "M-10 0L-9-26L-5-24L0-27L5-24L9-26L10 0Z") +
  P("#86b063", "M0-15L-5-22L-1.500-20L0-23.500L1.500-20L5-22Z") +
  E(yellow, 0, -9.5, 5.8, 7) +
  L("#c98a2e", 1.3, "M-4-14L4-5M-4-5L4-14");
const scale =
  R(steel2, -21, -47, 42, 4, 2) +
  R(steel2, -3, -46, 6, 10) +
  P(green2, "M-17 0L-13-38H13L17 0Z") +
  C("#ffffff", 0, -20, 12) +
  L(navy, 1.6, "M0-30V-28M-10-20H-8M10-20H8M0-10V-12") +
  L(red, 2.4, "M0-20L5-27");
const bottle =
  R("#5b9bd0", -3, -30, 6, 5, 1) +
  P("#d3ebf2", "M-3-25H3C6-21 7-19 7-16V0H-7V-16C-7-19-6-21-3-25Z") +
  R("#8ec4da", -7, -12, 14, 6);

export default group({
  market: (k) =>
    room(k.leaf, 92) +
    R(steel2, 8, 0, 4, 76) +
    R(steel2, 152, 0, 4, 76) +
    R(pink, -60, -80, 292, 94) +
    [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6]
      .map((i) => R("#ffffff", 6 + i * 32, -80, 16, 94))
      .join("") +
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
      .map((i) => C(i % 2 === 0 ? pink : "#ffffff", -2 + i * 16 + 0, 14, 8))
      .join("") +
    [
      [22, 74],
      [43, 74],
      [64, 74],
      [32, 53],
      [54, 53],
    ]
      .map(([x, y]) => at(x, y, 1.15, pineapple))
      .join("") +
    [84, 104].map((x) => part("pie", x, 75, 0.95, pie)).join("") +
    part("scale", 138, 75, 1, scale) +
    board(-60, 232, 74) +
    R(k.leaf[2], -60, 81, 292, 131),
  sea: (k) =>
    wall(k.blue[0]) +
    ground(k.sea, 48) +
    R(k.sea2, -60, 62, 292, 20) +
    ground(k.sand, 78) +
    part(
      "boat",
      40,
      60,
      1,
      P("#a5652f", "M-34-5C-12-1 8-2 34-20C28-4 18 4 2 4H-22Z") +
        L("#a5652f", 2, "M-16-3V-15M8-4V-16") +
        R(coral, -21, -18, 35, 4, 2) +
        R(pink, 25, -15, 5, 7, 1),
    ) +
    R(steel2, 108, 20, 4, 78) +
    at(
      110,
      54,
      1,
      P(yellow, "M-50-24C-46-48-24-58 0-58S46-48 50-24Z") +
        P("#ffffff", "M-20-24C-18-44-10-57 0-58C10-57 18-44 20-24Z") +
        C(yellow2, 0, -59, 2.6),
    ) +
    legs(130, 154, 84, 100) +
    board(126, 158, 82) +
    part("coffee", 142, 83, 0.62, coffee) +
    L("#a5652f", 4, "M62 102L70 88M104 102L96 88") +
    L(coral, 7, "M52 66L68 90H106"),
  "chiang-mai": (k) =>
    wall(k.leaf[0]) +
    P(
      k.isLight ? "#a8cba0" : "#31573d",
      "M-60 80V60C-30 36-10 34 14 52C36 14 66 10 92 46C110 26 138 22 160 46C190 34 210 44 232 60V80Z",
    ) +
    P(k.isLight ? "#86b583" : "#44704e", "M-60 90V74C-20 56 10 60 40 70C80 52 120 56 232 76V90Z") +
    ground(k.leaf[1], 84) +
    E(k.leaf[2], 84, 102, 56, 3) +
    part(
      "red-truck",
      84,
      100,
      1,
      R(red, -54, -52, 72, 42, 5) +
        R(k.pane, -47, -44, 26, 15, 2) +
        R(k.pane, -16, -44, 26, 15, 2) +
        P(red, "M14-40H30C36-40 39-34 42-26L52-23Q55-22 55-18V-10H14Z") +
        P(k.pane, "M21-35H29C33-35 35-31 37-25H21Z") +
        R(red2, -54, -20, 109, 11, 3) +
        R(yellow, 50, -19, 5, 5, 1) +
        R(cream, -54, -55, 72, 5, 2) +
        wheel(k, -33, -9, 10) +
        wheel(k, 34, -9, 10),
    ),
  "bus-station": (k) =>
    room(k.blue, 62, [58, 103, 48], [140, 104, 24]) +
    R(green, -60, -80, 292, 88) +
    R(green2, -60, 4, 292, 6) +
    R(green2, 108, 8, 6, 96) +
    R(green2, 104, 98, 14, 6, 2) +
    R(green2, 111, 30, 18, 3) +
    part(
      "clock",
      132,
      32,
      1,
      C(navy, 0, 0, 13) + C("#ffffff", 0, 0, 10.5) + L(navy, 2.4, "M0-7V0L5 3"),
    ) +
    legs(16, 100, 80, 103, navy2) +
    board(10, 106, 76, "#5b9bd0", "#3f7fb8") +
    [128, 142, 156].map((x) => at(x, 82, 1, bottle)).join("") +
    R(cream, 117, 72, 52, 9, 2) +
    P(red, "M118 80H168L165 104H121Z") +
    P(red2, "M118 80H168L167.300 86H118.700Z"),
});
