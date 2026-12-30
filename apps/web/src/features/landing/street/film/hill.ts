import { clamp, mix } from "./numbers.ts";

export const hillPath =
  "M-6400 850C-5200 840 -3600 810 -2600 730C-2100 690 -1443 704 -1146 504C-835 292 -531 150 -260 150H420C1100 150 1900 330 2900 700C4200 1180 6000 1500 8000 1600";

export function hillAt(x: number): number {
  const index = clamp(
    edge.findIndex((point) => point.x >= x),
    1,
    edge.length - 1,
  );
  const [before, after] = [edge[index - 1], edge[index]];
  if (before === undefined || after === undefined) return 150;
  return mix(before.y, after.y, clamp((x - before.x) / (after.x - before.x || 1)));
}

const curves = [
  [-6400, 850, -5200, 840, -3600, 810, -2600, 730],
  [-2600, 730, -2100, 690, -1443, 704, -1146, 504],
  [-1146, 504, -835, 292, -531, 150, -260, 150],
  [420, 150, 1100, 150, 1900, 330, 2900, 700],
  [2900, 700, 4200, 1180, 6000, 1500, 8000, 1600],
] as const;

const parts = 60;

const edge = curves.flatMap(([ax, ay, bx, by, cx, cy, dx, dy]) =>
  Array.from({ length: parts + 1 }, (_, index) => {
    const share = index / parts;
    return { x: along([ax, bx, cx, dx], share), y: along([ay, by, cy, dy], share) };
  }),
);

function along(
  [from, bend, turn, to]: readonly [number, number, number, number],
  share: number,
): number {
  const rest = 1 - share;
  return (
    rest ** 3 * from + 3 * rest ** 2 * share * bend + 3 * rest * share ** 2 * turn + share ** 3 * to
  );
}
