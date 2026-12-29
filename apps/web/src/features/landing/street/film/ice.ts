import type { FilmWindow } from "./film-window.ts";
import { spring, swing, type Spring } from "./springs.ts";
import { glassSea } from "./street-places.ts";

export interface Cube {
  x: number;
  readonly y: number;
  readonly size: number;
  readonly turned: number;
  under: WordPlace | undefined;
  readonly isDeep: boolean;
  readonly down: Spring;
  readonly turning: Spring;
  readonly aside: Spring;
  isFalling: boolean;
  isDipped: boolean;
}

export interface WordPlace {
  readonly x: number;
  readonly first: number;
  readonly last: number;
}

export function iceUnder(words: readonly WordPlace[], { isPhone }: FilmWindow): readonly Cube[] {
  const sizes = isPhone ? [16.5, 14.5, 11.5, 15.5] : [10.2, 9.4, 8, 9.8];
  const loose: readonly LooseCube[] = isPhone
    ? [
        { x: 80, y: 21, size: 13, turned: 24, isDeep: true },
        { x: 118, y: 27, size: 12, turned: -16, isDeep: true },
      ]
    : [
        { x: 114, y: 1.4, size: 9, turned: 16, isDeep: false },
        { x: 124, y: 2.2, size: 7.6, turned: -20, isDeep: false },
        { x: 79, y: 21, size: 13, turned: 24, isDeep: true },
        { x: 106, y: 27, size: 12, turned: -16, isDeep: true },
      ];
  return [
    ...words.map((under, index) => {
      const size = sizes[index % sizes.length] ?? 10;
      const turned = turns[index % turns.length] ?? 0;
      return cubeAt({ x: under.x, y: size * 0.1, size, turned, isDeep: false }, under);
    }),
    ...loose.map((place) => cubeAt(place, undefined)),
  ];
}

export function swimTo(cube: Cube, { x, under }: Cube): void {
  cube.aside.at += cube.x - x;
  cube.x = x;
  cube.under = under;
}

export function letFall({ down, turning }: Cube, from: number): void {
  down.at = -from;
  down.speed = 0;
  turning.at = 0;
}

export function float(cube: Cube, seconds: number, onSplash: () => void): boolean {
  const { down, turning, aside } = cube;
  if (cube.isFalling) {
    down.speed += gravity * seconds;
    down.at += down.speed * seconds;
    if (down.at < 0) return true;
    cube.isFalling = false;
    down.at = 0;
    down.speed = 26;
    turning.speed = cube.turned > 0 ? -70 : 70;
    onSplash();
  }
  const moves = [swing(down, seconds), swing(turning, seconds), swing(aside, seconds)];
  return moves.includes(true);
}

const turns = [-9, 7, -13, 10, 14];
const gravity = 900;

interface LooseCube extends Pick<Cube, "x" | "y" | "size" | "turned" | "isDeep"> {}

function cubeAt({ x, y, size, turned, isDeep }: LooseCube, under: WordPlace | undefined): Cube {
  return {
    x,
    y: glassSea + y,
    size,
    turned,
    under,
    isDeep,
    down: isDeep ? spring(60, 5) : spring(130, 6.5),
    turning: spring(70, 4.2),
    aside: spring(90, 7),
    isFalling: false,
    isDipped: false,
  };
}
