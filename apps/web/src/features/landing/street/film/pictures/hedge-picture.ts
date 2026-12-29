import { box, dot, oval, shape } from "../drawing.ts";

export const hedgeRepeatWidth = 640;

export const hedgeRepeats = 5;

export interface Hedge {
  readonly speed: number;
  readonly markup: string;
}

export function drawHedges(): readonly Hedge[] {
  return rows.map(({ speed, ...row }) => ({ speed, markup: drawRow(row) }));
}

type Bush = readonly [x: number, up: number, size: number];

interface BushRow {
  readonly base: number;
  readonly bushes: readonly Bush[];
  readonly body: string;
  readonly shade: string;
  readonly leaf: string;
}

function drawRow({ base, bushes, body, shade, leaf }: BushRow): string {
  const all = Array.from({ length: hedgeRepeats }, (_, index) => index * hedgeRepeatWidth);
  const drawn = all.flatMap((later) =>
    bushes.map(([x, up, size]) => {
      const round = { x: x + later, y: base - up, size };
      return `${dot(round.x, round.y, size, body)}${shadow(round, shade)}${leaves(round, leaf)}`;
    }),
  );
  const ground = { x: -80, y: base, width: hedgeRepeats * hedgeRepeatWidth + 160, height: 260 };
  return `${drawn.join("")}${box(ground, body)}`;
}

interface RoundBush {
  readonly x: number;
  readonly y: number;
  readonly size: number;
}

function shadow({ x, y, size }: RoundBush, colour: string): string {
  const at = (turn: number) =>
    `${(x + size * Math.cos(turn / 57.3)).toFixed(1)} ${(y + size * Math.sin(turn / 57.3)).toFixed(1)}`;
  const wide = size * 1.3;
  return shape(
    `M${at(-72)}A${size} ${size} 0 0 1 ${at(40)}A${wide} ${wide} 0 0 0 ${at(-72)}Z`,
    colour,
  );
}

function leaves({ x, y, size }: RoundBush, colour: string): string {
  return leafPlaces
    .map(([left, up, turn]) => {
      const place = { x: rounded(x + left * size), y: rounded(y + up * size) };
      const about = `transform="rotate(${turn} ${place.x} ${place.y})"`;
      return oval({ ...place, wide: 1.9, high: 4.4 }, colour, about);
    })
    .join("");
}

function rounded(value: number): number {
  return Math.round(value * 10) / 10;
}

const leafPlaces = [
  [-0.5, -0.28, -48],
  [-0.18, -0.62, -16],
  [0.22, -0.5, 22],
  [-0.08, -0.2, -26],
  [-0.46, 0.1, -40],
] as const;

const rows = [
  {
    speed: 1.2,
    base: 74,
    body: "#bdd4b6",
    shade: "#b1caa9",
    leaf: "#d3e3cd",
    bushes: [
      [30, 14, 40],
      [92, 22, 50],
      [160, 12, 36],
      [214, 20, 44],
      [286, 26, 54],
      [356, 12, 36],
      [412, 20, 46],
      [478, 12, 34],
      [536, 24, 52],
      [600, 14, 38],
    ],
  },
  {
    speed: 1.55,
    base: 108,
    body: "#a6c49f",
    shade: "#99ba91",
    leaf: "#c0d6b9",
    bushes: [
      [42, 16, 46],
      [122, 24, 54],
      [196, 12, 36],
      [250, 18, 42],
      [330, 26, 56],
      [404, 14, 38],
      [462, 20, 48],
      [534, 12, 34],
      [592, 20, 46],
    ],
  },
] as const;
