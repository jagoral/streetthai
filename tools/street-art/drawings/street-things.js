// What the story puts into a street scene, each on no ground, in the coordinates of the tile of that scene (164 x 112).
// The app lays them over the scene, so none of them may lie under something of the scene, unless it draws that once more.
import {
  lampOf,
  C,
  steel2,
  E,
  L,
  P,
  R,
  at,
  basket,
  coral,
  cream,
  fan,
  eatenLunch,
  lunchPlace,
  lyingHelmet,
  openLunch,
  navy,
  parcel,
  part,
  purple,
  purple2,
  red,
  red2,
  wheel,
  yellow,
  yellow2,
  brown,
  brown2,
} from "./one-hand.js";
import { svg } from "./scene.js";
import { pie } from "./trips.js";

const ticket = at(
  8,
  -9,
  1,
  `<g data-part="ticket">${R("#ffffff", -8, -5, 16, 10, 1) + R(coral, 4, -5, 4, 10, 1) + L("#8fa4b8", 1.4, "M-5-1.500H1M-5 2H-1")}</g>`,
  -8,
);
// He has untied it. In it lies a helmet like his own, only a very small one
const open =
  P("#8c5a4e", "M-15-22H15V-10H-15Z") +
  part("small-helmet", 0, -12, 0.64, lyingHelmet()) +
  `<g data-part="box">${
    R(brown, -15, -18, 30, 18, 1.5) +
    P(brown2, "M7-18H15V-1.500Q15 0 13.500 0H7Z") +
    P("#e3bd88", "M-15-18L-25-12L-22-8L-13-14ZM15-18L25-12L22-8L13-14Z") +
    L(cream, 2, "M-9-3C-4-9 2 2 9-5")
  }</g>`;
const box = (drawing) => `<g data-part="box">${drawing}</g>`;
/** The shadow that a thing throws on what it stands on. */
const shadow = (colour, rx) => E(colour, 0, 0, rx, 2);
const onStool = (k, drawing) => at(46, 81, 0.92, shadow(k.blue[2], 17) + drawing);
const bus = (k) =>
  `<g data-part="bus">${
    P(red, "M2 62V45L5 24Q7 14 17 14H98Q104 14 104 20V62Z") +
    R(cream, 2, 45, 102, 7) +
    R(red2, 2, 56, 102, 7) +
    P(k.pane, "M8 23Q9 20 12 20H18V39H5.5Z") +
    R(navy, 21, 19, 17, 43, 2) +
    R(k.pane, 23.5, 22, 12, 22, 1) +
    [42, 63, 84].map((x) => R(k.pane, x, 20, 17, 18, 2)).join("") +
    R(yellow, 2, 53, 5, 5, 1) +
    wheel(k, 50, 62, 9) +
    wheel(k, 88, 62, 9)
  }</g>` +
  part(
    "tea",
    71.5,
    20,
    0.8,
    L(coral, 2, "M1 6L5-1") +
      P("#ffffff", "M0 0L-6 7L-5 17H6L7 7Z") +
      P("#e8925a", "M-5.5 10H6.5L6 17H-5Z"),
  );

// Late in the evening the power is out. The night lies over the whole scene and goes on outside, but not where something still shines
const night = (k, opacity, hole) =>
  `<path fill="${k.isLight ? "#1f3070" : "#1c2b66"}" fill-rule="evenodd" opacity="${opacity}" d="M-60-80H232V212H-60Z${hole}"/>`;
const round = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const glow = (opacity, d) => `<path fill="#ffe6b8" opacity="${opacity}" d="${d}"/>`;
const byCandle = (k) =>
  night(k, 0.3, round(61, 46, 74)) +
  night(k, 0.3, round(61, 46, 58)) +
  night(k, 0.3, round(61, 46, 42)) +
  glow(0.08, round(61, 46, 58)) +
  glow(0.1, round(61, 46, 42)) +
  glow(0.22, round(61, 40, 18)) +
  at(61, 63, 1, E("#ffffff", 0, -1, 9, 2)) +
  part(
    "candle",
    61,
    62,
    1.15,
    R("#fffaf0", -3, -15, 6, 15, 1.5) +
      R("#ecd3c0", 0.5, -15, 2.5, 15, 1) +
      part(
        "flame",
        0,
        -15,
        1,
        P("#ffd27a", "M0-13C5-7 4 0 0 0S-5-7 0-13Z") +
          P("#fffdf2", "M0-7C2.5-4 2 0 0 0S-2.5-4 0-7Z"),
      ),
  );
// His lamp is dead, and the headlight finds the vest
const beam = "M114 31L-60-50V130L114 45Z";
const byHeadlight = (k) =>
  part("lamp", 73, 4, 0.7, lampOf({ isLight: false }).replaceAll(yellow, steel2)) +
  night(k, 0.7, beam) +
  glow(0.24, beam) +
  at(95, 59, 0.95, lyingHelmet()) +
  at(95, 55, 1, basket(k)) +
  part("headlight", 115, 38, 1, C("#ffd27a", 0, 0, 7.5) + C("#fffdf2", 0, 0, 5));

const things = {
  // both lie over the shut box of the scene and hide its lid
  "ploy/desk": {
    "lunch-eaten": (k) => part("lunch-eaten", ...lunchPlace, eatenLunch(k.lilac[0])),
    "lunch-open": (k) => part("lunch-open", ...lunchPlace, openLunch(k.lilac[0])),
  },
  "ride/motorbike": {
    box: (k) => onStool(k, box(parcel())),
    "box-open": (k) => onStool(k, open),
    "box-with-ticket": (k) => onStool(k, box(parcel(ticket))),
    "power-out": byHeadlight,
    "box-in-basket": (k) => at(95, 55, 1, at(-7, 7, 0.8, box(parcel()), -6) + basket(k)),
  },
  "ride/traffic": {
    "food-box": (k) =>
      at(134, 58, 1, shadow(k.blue[2], 17)) +
      part(
        "food-box",
        134,
        58,
        1,
        P("#dde3ea", "M-17-9H17L14 0H-14Z") +
          P("#ffffff", "M-13-18H13L18-9H-18Z") +
          R("#b9c3d2", -18.5, -10.5, 37, 2.5, 1) +
          L("#e05f86", 2, "M-8-18V0M8-18V0"),
      ),
  },
  "stall/dinner": {
    // the helmet lies in front of the table, so it comes once more
    pies: () =>
      [118, 136, 154].map((x) => part("pie", x, 63, 0.85, pie)).join("") +
      at(132, 82, 0.9, lyingHelmet()),
    "power-out": byCandle,
    "empty-chair": (k) =>
      at(98, 110, 1, shadow(k.rose[2], 18)) +
      part(
        "empty-chair",
        98,
        110,
        1,
        L("#c9a9a6", 4, "M-10 0V-22M10 0V-22") +
          P("#fffaf0", "M-15-50Q-15-54-11-54H11Q15-54 15-50L13-24H-13Z") +
          L("#c9a9a6", 3, "M-6-46V-31M0-46V-31M6-46V-31") +
          R("#fffaf0", -16, -26, 32, 6, 3) +
          R("#e3d3cb", -14, -21, 28, 2.5, 1),
      ),
  },
  "stall/closed": {
    "three-fans": (k) =>
      [
        [yellow, yellow2, 42, 103],
        [purple, purple2, 82, 106],
        ["#4fb3a5", "#2f8f83", 122, 103],
      ]
        .map(([front, back, x, y]) => at(x, y, 1, shadow(k.rose[2], 13) + fan(front, back)))
        .join(""),
  },
  "trips/bus-station": {
    bus,
    helmet: () => part("helmet", 36, 77, 0.95, lyingHelmet()),
    box: (k) => at(74, 77, 1, shadow(k.blue[2], 17) + box(parcel())),
  },
};

export default {
  names: Object.fromEntries(
    Object.entries(things).map(([scene, its]) => [scene, Object.keys(its)]),
  ),
  draw: ({ scene, name, theme }) => svg(theme, things[scene][name]),
};
