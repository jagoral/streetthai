// The house of the Learner: the door of Golf, whose thing is his red gloves, and what the landlady has to do with, whose thing is two keys.
import { EmptyTableScene, shrugsAt } from "../../../apps/web/src/features/acts/empty-table.ts";
import {
  CatArms,
  CatBehind,
  CatHead,
} from "../../../apps/web/src/features/acts/cat/cat-drawing.tsx";
import { still } from "../../../apps/web/src/features/words/moving/still.ts";
import {
  otherGlove,
  flipped,
  C,
  L,
  P,
  R,
  at,
  board,
  bucket,
  coral,
  drop,
  fan,
  glass,
  glove,
  green,
  legs,
  navy,
  navy2,
  part,
  pink,
  purple,
  purple2,
  slippers,
  steel,
  steel2,
  wood,
  yellow,
  yellow2,
} from "./one-hand.js";
import { posed } from "./posed.js";
import { group, room } from "./scene.js";

const iceBag =
  P("#8ec4da", "M-5-27L-9-34L0-31L9-34L5-27Z") +
  P("#a9d9ea", "M-5-28H5C24-22 26-2 14 0H-14C-26-2-24-22-5-28Z") +
  [
    [-11, -13, 12],
    [1, -17, -10],
    [7, -9, 20],
    [-4, -8, -14],
  ]
    .map(([x, y, turn]) => at(x, y, 1, R("#ffffff", -4, -4, 8, 8, 2), turn))
    .join("") +
  R(coral, -6, -30, 12, 4, 2);
const key = (front, back) =>
  P(back, "M-2.500 6H2.500V30L0 33L-2.500 30ZM2 20H8V24H2ZM2 27H7V31H2Z") +
  C(front, 0, 0, 9) +
  C(back, 0, -2.5, 3);

// the cat behind a table with nothing on it, which the page lets look and shrug (apps/web/src/features/acts/empty-table.ts)
const catAt = (drawing) => at(171, 199, 1.62, drawing);
const emptyTable = (k, stopsAt) =>
  room(k.blue, 92.5, [87, 104, 54]) +
  part(
    "cat-at-table",
    -9.95,
    -9.68,
    0.5377,
    posed(
      new EmptyTableScene(),
      catAt(still(CatBehind) + still(CatHead)) +
        P("#a5652f", "M86 168L80 212H91L98 168ZM256 168L262 212H251L244 168Z") +
        R(wood, 66, 161, 210, 11, 4) +
        catAt(still(CatArms)),
      stopsAt,
    ),
  );

export default group({
  "empty-table": (k) => emptyTable(k),
  "empty-table-shrug": (k) => emptyTable(k, shrugsAt),
  door: (k) =>
    room(k.leaf, 92, [64, 104, 44]) +
    R(wood, 112, 4, 62, 90, 2) +
    R(navy2, 118, 10, 60, 84) +
    R(navy, 126, 18, 40, 26, 2) +
    R(navy, 126, 72, 40, 22, 2) +
    part("knob", 154, 60, 1, C(yellow2, 0, 1.5, 6.5) + C(yellow, 0, 0, 6)) +
    legs(26, 102, 78, 104) +
    board(20, 108, 74) +
    part("gloves", 64, 75, 1, at(-21, 0, 1.25, glove) + flipped(21, 0, 1.25, otherGlove)),
  boxing: (k) =>
    room(k.leaf, 84, [99, 104, 50]) +
    L(steel2, 2.6, "M157-60V16") +
    part(
      "bag",
      157,
      14,
      1,
      R(k.tyre, -12, 0, 24, 66, 6) + R(navy2, -12, 14, 24, 5) + R(navy2, -12, 46, 24, 5),
    ) +
    legs(51, 139, 96, 106) +
    board(46, 145, 92) +
    at(65, 93, 1.35, glove) +
    flipped(113, 93, 1.35, otherGlove) +
    part("ice", 115, 48, 0.9, iceBag),
  "air-con": (k) =>
    room(k.leaf, 90) +
    R("#ffffff", 8, 10, 88, 30, 5) +
    R("#dce6ef", 8, 28, 88, 12, 5) +
    R(navy2, 16, 31, 72, 4, 2) +
    C("#86b063", 86, 21, 2.2) +
    part("drop", 40, 52, 1.2, drop) +
    board(-60, 232, 89) +
    part("bucket", 40, 90, 1, bucket()) +
    part("fan", 88, 90, 0.9, fan(purple, purple2)) +
    R(wood, 120, 24, 42, 7, 3) +
    R(steel2, 131, 28, 3, 7, 1.5) +
    R(steel2, 149, 28, 3, 7, 1.5) +
    part("keys", 132.5, 41, 1, key(yellow, yellow2), 6) +
    part("second-key", 150.5, 41, 1, key(steel, steel2), -6),
  saturday: (k) =>
    room(k.leaf, 70, [82, 106, 58]) +
    legs(30, 134, 66, 106) +
    board(20, 144, 62) +
    [
      ["#5b9bd0", yellow, 48],
      ["#f0973c", pink, 82],
      ["#86b063", coral, 116],
    ]
      .map(([drink, straw, x]) => part("glass", x, 63, 1.2, glass(drink, straw)))
      .join("") +
    R(k.leaf[2], 30, 84, 104, 17, 4) +
    [
      [purple, 50],
      [yellow2, 82],
      [green, 114],
    ]
      .map(([colour, x]) => part("slippers", x, 93, 1, slippers(colour)))
      .join(""),
});
