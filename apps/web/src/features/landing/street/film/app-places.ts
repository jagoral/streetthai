import type { FilmWindow } from "./film-window.ts";
import { mix, passed, type Span } from "./numbers.ts";

export interface AppPlace {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly turn: number;
}

export type AppPlaces = readonly [before: AppPlace, inside: AppPlace, after: AppPlace];

export function appPlaces({ width, height, unit, isPhone, isLow }: FilmWindow): AppPlaces {
  if (!isPhone) {
    const scale = 0.92 * unit;
    const x = width * 0.475;
    return [
      { x, y: height + 422 * scale + 40 * unit, scale, turn: 5 },
      { x, y: height * 0.5 + 24 * unit, scale: scale * 0.97, turn: 0 },
      { x: width * 0.52, y: height + 422 * scale + 60 * unit, scale: scale * 0.96, turn: 4 },
    ];
  }
  const scale = isLow
    ? Math.max(0.83, 0.83 * unit)
    : Math.min(0.85, (height / unit - 191) / 827) * unit;
  const x = width * 0.5;
  const under = height + 440 * scale;
  return [
    { x, y: under, scale, turn: 5 },
    { x, y: (isLow ? 176 : 179) * unit + 433 * scale, scale, turn: 0 },
    { x, y: under, scale: scale * 0.96, turn: 4 },
  ];
}

export function appPlaceAt(
  [before, inside, after]: AppPlaces,
  time: number,
  { arrival, leave }: AppWay,
): AppPlace {
  const isLeaving = time >= leave[0];
  const [from, to] = isLeaving ? [inside, after] : [before, inside];
  const share = isLeaving ? passed(time, ...leave) ** 1.6 : 1 - (1 - passed(time, ...arrival)) ** 3;
  return {
    x: mix(from.x, to.x, share),
    y: mix(from.y, to.y, share),
    scale: mix(from.scale, to.scale, share),
    turn: mix(from.turn, to.turn, share),
  };
}

export interface AppWay {
  readonly arrival: Span;
  readonly leave: Span;
}
