import type { PileThing } from "./falling-pile.ts";

/** Where a thing of the pile is drawn. A thing that is still in the air stands higher. */
export function onPile(place: number, { height, pressed }: PileThing): string {
  const [x, y] = places[place] ?? [0, 0];
  const turn = ((place * 47) % 50) - 25;
  const middle = `translate(${45.2 + x / 0.84} ${(-y * 1.1 - height).toFixed(2)})`;
  const shape = `scale(${(1 + pressed * 0.5).toFixed(3)} ${(1 - pressed).toFixed(3)})`;
  return `${middle} ${shape} translate(0 -8.7) rotate(${turn}) scale(.6) translate(0 14.5)`;
}

/** Where the things of a pile lie, from the table up, in the order in which they fall. */
export const places: readonly (readonly [x: number, y: number])[] = [
  [0, 0],
  [-15, 0],
  [15, 0],
  [-8, 11],
  [8, 11],
  [30, 0],
  [-30, 0],
  [22, 11],
  [0, 22],
  [15, 22],
  [-22, 11],
  [-15, 22],
  [7, 33],
  [-7, 33],
  [0, 44],
  [29, 20],
];
