// The places of Ploy, a colleague. Her thing is the iced coffee, and nobody stands there, not even an animal.
import {
  L,
  P,
  R,
  at,
  board,
  chili,
  coffee,
  coral,
  coral2,
  egg,
  lampOf,
  lunch,
  lunchPlace,
  mound,
  navy,
  paper,
  part,
  pink,
  pink2,
  plate,
  purple,
  purple2,
  green,
  green2,
  red,
  red2,
  shutUmbrella,
  steam,
  steel,
  steel2,
  yellow,
  yellow2,
  ground,
  wall,
} from "./one-hand.js";
import { group, room } from "./scene.js";

const peel =
  P(yellow, "M-13-9C-9-1 4 2 13-6C14-7 13-9 12-9C4-5-5-6-10-12C-12-13-14-11-13-9Z") +
  P(yellow2, "M-10-4C-3 1 6 1 13-6C14-7 13-9 12-9C6-3-3-2-10-4Z");
// two of them on one stem
const bananas =
  at(-12, -12, 0.95, at(12, 12, 1, peel), -24) + peel + R("#8c5a4e", -15, -15.5, 5, 5.5, 1.5);
const screen =
  R(navy, -27, -60, 54, 44, 5) +
  R("#dfe8f4", -22, -55, 44, 34, 2) +
  L("#a9c0dd", 3, "M-15-47H14M-15-39H14M-15-31H-1") +
  R(steel2, -4, -16, 8, 14) +
  R(steel2, -14, -4, 28, 4, 2);
const onDesk = (k, top) => wall(k.lilac[0]) + ground(k.lilac[1], top) + board(-60, 232, top);
const basil = (more = "") =>
  plate(
    at(-7, 0, 0.85, mound("#fffaf0", "#e6dcc6")) +
      at(8, 0, 0.85, mound("#a8683f", "#87492a") + L("#6b8a3e", 2.6, "M-9-11L-4-14M2-10L7-12")) +
      at(-6, 0, 1, egg) +
      more,
  );
const lunchForTwo = (more) => (k) =>
  onDesk(k, 90) +
  at(20, 0, 1, lampOf(k)) +
  part("plate", 64, 91, 1.6, basil(more)) +
  part("coffee", 116, 91, 1.12, coffee) +
  part("empty-plate", 148, 91, 0.8, plate(L(steel2, 2.4, "M-10-7L8-9")));
const mug =
  L("#3f7fb8", 5, "M13-20C24-22 24-5 12-6") +
  P("#5b9bd0", "M-15-28H15L13-2Q13 0 11 0H-11Q-13 0-13-2Z") +
  P("#3f7fb8", "M7-28H15L13-2Q13 0 11 0H4Q8-10 7-28Z") +
  R("#dceaf6", -16.5, -30, 33, 4, 2) +
  P("#86b063", "M-7-28C-17-30-17-40-14-43C-5-40-3-33-7-28Z") +
  P("#6b8a3e", "M-7-28C-7-38 1-40 5-40C5-32 0-28-7-28Z");

export default group({
  desk: (k) =>
    onDesk(k, 90) +
    part("screen", 20, 90, 1, screen) +
    part("lunch", ...lunchPlace, lunch) +
    part("bananas", 16.5, 90, 0.95, bananas) +
    part("coffee", 149, 90, 1.15, coffee),
  "lunch-two": lunchForTwo(at(9, -15, 0.7, chili(-12)) + at(1, -8, 0.7, chili(10))),
  "lunch-two-not-spicy": lunchForTwo(""),
  "lunch-four": (k) =>
    onDesk(k, 88) +
    part(
      "rice",
      19,
      89,
      1.1,
      plate(mound("#fffaf0", "#e6dcc6") + L("#86b063", 4, "M-15-7L-11-7M-16-11L-12-12")),
    ) +
    steam(k.isLight ? k.lilac[2] : "#8f84bd", 74, 42, 1) +
    part("coffee", 42, 89, 0.8, coffee) +
    part(
      "curry",
      80,
      89,
      1,
      P("#e0502f", "M-27-30C-20-37 20-37 27-30Z") +
        L("#6b8a3e", 4, "M14-32L19-35M-19-32L-14-34") +
        chili(-10, -5, -33) +
        chili(16, 9, -32) +
        P("#ffffff", "M-31-31H31C29-12 18 0 10 0H-10C-18 0-29-12-31-31Z") +
        P("#ccd6e6", "M14-31H31C29-12 18 0 10 0H2C12-8 16-18 14-31Z"),
    ) +
    part("mug", 120, 89, 0.8, mug) +
    part(
      "chilies",
      146,
      89,
      0.8,
      plate(chili(-20, -6, -8) + chili(160, 8, -9) + chili(-4, 2, -14)),
    ),
  umbrellas: (k) =>
    room(k.lilac, 92) +
    R(steel2, -60, 22, 172, 4, 2) +
    [
      [red, red2],
      [green, green2],
      [yellow, yellow2],
      ["#5b9bd0", "#3f7fb8"],
      [pink, pink2],
      [purple, purple2],
      [coral, coral2],
    ]
      .map(([front, back], i) => part("umbrella", 2 + i * 16, 23, 1.25, shutUmbrella(front, back)))
      .join("") +
    R(paper, 120, 62, 52, 50, 2) +
    R(steel, 120, 62, 52, 5, 2) +
    R(steel2, 138, 76, 14, 3, 1.5) +
    R(steel2, 138, 94, 14, 3, 1.5) +
    part("coffee", 141, 62, 1, coffee),
});
