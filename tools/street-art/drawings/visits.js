// Visits: the table of Ploy's parents, a birthday, and a friend who arrives.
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
  coral2,
  cream,
  legs,
  mound,
  navy,
  navy2,
  part,
  pink,
  plate,
  purple,
  purple2,
  pink2,
  steam,
  steel2,
  wood,
  yellow,
  yellow2,
  green,
  green2,
} from "./one-hand.js";
import { group, room } from "./scene.js";

const pot =
  L(steel2, 4, "M16-26L30-48") +
  P("#e8925a", "M-20-25C-14-31 14-31 20-25Z") +
  R(purple2, -29, -20, 58, 5, 2.5) +
  P(purple, "M-23-26H23V-7Q23 0 15 0H-15Q-23 0-23-7Z") +
  P(purple2, "M12-26H23V-7Q23 0 15 0H7Q12-8 12-26Z") +
  R("#c4b4e0", -25, -28, 50, 4, 2);
const fish =
  P("#d98a4a", "M-15-9C-8-18 8-18 14-10L22-16V-3L14-8C8-2-8-2-15-9Z") +
  C(navy, -9, -10, 1.5) +
  L("#b56c34", 1.8, "M-2-13L0-6M4-13L6-6");
const balloon = (front, back) =>
  L(steel2, 1.6, "M0 18C-3 28 3 38 0 52") +
  P(back, "M-4 20L0 15L4 20Z") +
  E(front, 0, 0, 14, 17) +
  E("#ffffff", -5, -7, 2.4, 4);
const suitcase =
  L(steel2, 4, "M-9-42V-52H9V-42") +
  R(coral, -22, -44, 44, 44, 6) +
  P(coral2, "M12-44H16Q22-44 22-38V-6Q22 0 16 0H12Z") +
  L(cream, 3, "M-11-43V-1M3-43V-1") +
  R(yellow, -13, -26, 4, 5, 1) +
  R(yellow, 1, -26, 4, 5, 1);

export default group({
  "ploys-home": (k) =>
    room(k.lilac, 70, [82, 104, 62]) +
    steam(k.isLight ? k.lilac[2] : "#8f84bd", 74, 24, 0.9) +
    part("fish", 32, 71, 0.95, plate(at(0, 1, 1.05, fish))) +
    part("pot", 80, 71, 1.15, pot) +
    part("rice", 128, 71, 0.9, plate(mound("#fffaf0", "#e6dcc6"))) +
    part("coffee", 156, 71, 0.8, coffee) +
    board(-4, 172, 70) +
    legs(14, 152, 76, 90) +
    [
      [purple, purple2, 50],
      [pink, pink2, 114],
    ]
      .map(([front, back, x]) =>
        part("cushion", x, 104, 1, R(front, -20, -10, 40, 10, 5) + R(back, -20, -5, 40, 5, 2.5)),
      )
      .join(""),
  birthday: (k) =>
    room(k.rose, 88) +
    part("balloon", 24, 36, 1.1, balloon(yellow, yellow2)) +
    part("balloon", 138, 30, 1.1, balloon("#5b9bd0", "#3f7fb8")) +
    board(-60, 232, 88) +
    part(
      "cake",
      82,
      89,
      1.25,
      [-12, 0, 12]
        .map(
          (x) =>
            R("#5b9bd0", x - 1.5, -50, 3, 12, 1) +
            P(yellow, `M${x} -60C${x + 4} -55 ${x + 3} -51 ${x} -51S${x - 4} -55 ${x} -60Z`),
        )
        .join("") +
        R("#f3dfc2", -25, -36, 50, 32, 4) +
        R(coral, -25, -19, 50, 5) +
        P(
          pink,
          "M-26-32Q-26-39-20-39H20Q26-39 26-32V-26C26-21 18-21 18-26C18-30 10-30 10-26V-22C10-17 2-17 2-22V-26C2-30-6-30-6-26C-6-21-14-21-14-26C-14-30-20-30-20-26S-26-22-26-26Z",
        ) +
        R("#ffffff", -32, -5, 64, 5, 2.5),
    ),
  "friend-arrives": (k) =>
    room(k.blue, 88, [58, 103, 28], [110, 103, 20]) +
    R(wood, 76, 2, 66, 87, 2) +
    R(k.pane, 82, 8, 54, 81) +
    P(navy2, "M82 8L98 14V95L82 89Z") +
    C(yellow, 93, 52, 2.6) +
    part("suitcase", 56, 103, 1.3, suitcase) +
    part(
      "backpack",
      114,
      103,
      1.05,
      L(green2, 4, "M-5-42C-5-50 5-50 5-42") +
        R(green, -17, -43, 34, 43, 11) +
        R(green2, -12, -20, 24, 17, 4) +
        R(yellow, -4, -21, 8, 4, 1.5) +
        L("#86cfb4", 2.4, "M-11-31H11"),
    ),
});
