// Lung Chai and his motorbike. It looks to the left, and his yellow helmet lies in its basket.
import {
  lampOf,
  C,
  L,
  P,
  R,
  at,
  basket,
  box,
  car,
  drop,
  flipped,
  lyingHelmet,
  motorbike,
  part,
  purple,
  purple2,
  steel,
  steel2,
  stool,
  wheel,
} from "./one-hand.js";
import { group, room } from "./scene.js";

const mirrors = (k) =>
  L(k.tyre, 2.6, "M19-64L14-79") +
  C(k.tyre, 12, -84, 7) +
  C(steel, 12, -84, 4) +
  C(steel, 38, -82, 4) +
  C(k.tyre, 23, -64, 7.5) +
  C(steel, 23, -64, 5);
/** The bike with its basket. Its wheels stand on 0,0, and the helmet lies at -42, -46. */
export const ride = (k) =>
  flipped(0, 0, 1, motorbike(k) + mirrors(k)) +
  part("helmet", -43, -43, 0.95, lyingHelmet()) +
  at(-43, -47, 1, basket(k));
const vest =
  L(steel2, 2.4, "M0-33V-29L-9-22M0-29L9-22") +
  P("#f08a3c", "M-9-24L-16-20L-13-6V14H13V-6L16-20L9-24L4-14H-4Z") +
  R("#ffe3a0", -13, -3, 26, 4) +
  R("#ffe3a0", -13, 6, 26, 4);

export default group({
  motorbike: (k) =>
    room(k.blue, 88, [46, 103, 18], [136, 103, 52]) +
    at(73, 4, 0.7, lampOf(k)) +
    at(46, 33, 0.95, vest) +
    part("stool", 46, 103, 1, stool()) +
    part("motorbike", 138, 102, 1, ride(k)),
  "rain-ride": (k) =>
    room(k.blue, 88, [104, 103, 56]) +
    P(
      k.isLight ? "#8b9cb8" : "#587093",
      "M-60-80H232V6C214 16 200 6 184 10C170 18 156 8 142 10C126 18 112 6 96 10C80 18 66 6 50 10C34 18 18 6 4 10C-14 16-40 8-60 10Z",
    ) +
    [
      [10, 36],
      [30, 62],
      [12, 88],
      [46, 32],
      [154, 34],
      [160, 66],
      [88, 26],
    ]
      .map(([x, y]) => at(x, y, 0.9, drop))
      .join("") +
    part("motorbike", 102, 102, 1, ride(k)) +
    part("second-helmet", 128, 57, 0.95, lyingHelmet(purple, purple2)),
  traffic: (k) =>
    room(k.blue, 56, [110, 104, 52]) +
    at(-18, 56, 0.95, car(k, "#8fb8dc", "#7fa9d6")) +
    at(44, 56, 0.95, car(k, "#f6bccb", "#eda3b6")) +
    at(172, 56, 0.95, car(k, "#f7dc94", "#ecca74")) +
    [-4, 30, 64].map((x) => R(k.blue[0], x - 26, 84, 20, 4, 1)).join("") +
    part("motorbike", 112, 104, 0.9, ride(k)),
  broken: (k) =>
    room(k.blue, 88, [78, 103, 46], [20, 103, 15]) +
    at(72, 102, 1, flipped(0, 0, 1, withoutFrontWheel(k) + mirrors(k))) +
    at(34, 102, 0.8, box(24, 20)) +
    part("wheel", 146, 87, 1, wheel(k, 0, 0, 15)),
});

/** The motorbike on its back wheel only, because the front one stands apart. */
function withoutFrontWheel(k) {
  return motorbike(k).replace(wheel(k, 38, -15, 15), "");
}
