import { clamp, mix, passed, type Span } from "./numbers.ts";

export const stopNames = [
  "glass",
  "app",
  "stall",
  "first-word",
  "second-word",
  "third-word",
  "ride",
  "driver",
  "far",
  "near",
  "door",
  "lights",
  "roof",
  "last-light",
  "end",
] as const;

export type StopName = (typeof stopNames)[number];

export interface Stop {
  readonly name: StopName;
  readonly at: number;
}

export interface Moments {
  readonly app: Span;
  readonly stall: Span;
  readonly load: number;
  readonly ride: Span;
  readonly driver: Span;
  readonly far: Span;
  readonly near: Span;
  readonly door: Span;
  readonly lights: Span;
  readonly end: number;
  readonly last: number;
}

export type StreetShot =
  | "glass"
  | "app"
  | "app-closer"
  | "stall"
  | "stall-closer"
  | "seat"
  | "ride"
  | "driver"
  | "driver-closer"
  | "under-the-road";

export type HillShot =
  | "before"
  | "driver"
  | "driver-closer"
  | "far"
  | "near"
  | "door"
  | "door-closer"
  | "lights"
  | "roof"
  | "last-light"
  | "end";

export interface Move<Shot> {
  readonly from: Shot;
  readonly to: Shot;
  readonly start: number;
  readonly end: number;
}

export interface FilmTimes {
  readonly moments: Moments;
  readonly stops: readonly Stop[];
  readonly streetMoves: readonly Move<StreetShot>[];
  readonly hillMoves: readonly Move<HillShot>[];
  timeOfStopOrEnd(name: StopName): number;
  toPlace(time: number): number;
  toTime(place: number): number;
  paceAt(time: number): number;
}

export function filmTimes(isPhone: boolean): FilmTimes {
  const moments = momentsOf(isPhone);
  const stops = stopsOf(moments, isPhone);
  const pauses = pausesOf(moments, isPhone);
  const paces = pacesOf(moments, isPhone);
  return {
    moments,
    stops,
    streetMoves: streetMovesOf(moments),
    hillMoves: hillMovesOf(moments, isPhone),
    timeOfStopOrEnd: (name) =>
      (stops.find((stop) => stop.name === name) ?? { at: moments.last }).at,
    toPlace: (time) =>
      pauses.reduce((place, { start, end, more }) => place + more * passed(time, start, end), time),
    toTime: (place) => timeAt(place, pauses),
    paceAt: (time) => paces.findLast(([from]) => time >= from)?.[1] ?? 1,
  };
}

interface Pause {
  readonly start: number;
  readonly end: number;
  readonly more: number;
}

function momentsOf(isPhone: boolean): Moments {
  const later = isPhone ? 0.8 : 0;
  const latest = later + (isPhone ? 0.4 : 0);
  const from = (start: number, end: number): Span => [start + later, end + later];
  return {
    app: [1, 1.43],
    stall: [2, 2.68],
    load: 3.1,
    ride: isPhone ? [3.5, 5.72] : [3.76, 4.95],
    driver: from(5.42, 6.02),
    far: from(6.5, 6.76),
    near: from(8, 8.24),
    door: from(8.86, 10.08),
    lights: [10.74 + later, 12.14 + latest],
    end: 12.88 + latest,
    last: 13.22 + latest,
  };
}

function stopsOf(
  { app, ride, driver, far, near, door, lights, last }: Moments,
  isPhone: boolean,
): readonly Stop[] {
  const stops: readonly Stop[] = [
    { name: "glass", at: 0 },
    { name: "app", at: app[1] - 0.02 },
    { name: "stall", at: 2.39 },
    { name: "ride", at: ride[1] - 0.02 },
    { name: "driver", at: driver[1] - 0.08 },
    { name: "far", at: far[0] + 0.1 },
    { name: "near", at: near[0] + 0.12 },
    { name: "door", at: door[1] - 0.02 },
    { name: "lights", at: isPhone ? lights[0] + 0.43 : lights[1] - 0.02 },
    { name: "end", at: last },
  ];
  if (!isPhone) return stops;
  const onAPhone: readonly Stop[] = [
    { name: "first-word", at: 3.76 },
    { name: "second-word", at: 4.3 },
    { name: "third-word", at: 4.86 },
    { name: "roof", at: mix(...lights, 0.62) },
    { name: "last-light", at: lights[1] - 0.05 },
  ];
  return [...stops, ...onAPhone].toSorted((one, other) => one.at - other.at);
}

function pausesOf({ app, driver, far, near, door }: Moments, isPhone: boolean): readonly Pause[] {
  const onAPhone = { start: app[0], end: app[1], more: 0.6 };
  const onADesktop = { start: far[0], end: far[1], more: 0.18 };
  return [
    ...(isPhone ? [onAPhone] : []),
    { start: driver[1] + 0.04, end: far[0], more: 0.16 },
    ...(isPhone ? [] : [onADesktop]),
    { start: near[0], end: near[1] - 0.1, more: 0.12 },
    { start: near[1], end: door[0] - 0.05, more: 0.12 },
  ];
}

function timeAt(place: number, pauses: readonly Pause[]): number {
  let left = place;
  for (const { start, end, more } of pauses) {
    if (left <= start) return left;
    if (left < end + more) return start + ((left - start) * (end - start)) / (end - start + more);
    left -= more;
  }
  return left;
}

function pacesOf(
  { app, ride, driver, far, near, door, lights }: Moments,
  isPhone: boolean,
): readonly Span[] {
  return [
    [0, 1.15],
    [0.95, isPhone ? 0.95 : 0.5],
    [app[1], 1.05],
    [2, 0.42],
    [2.4, 1.3],
    [ride[0], isPhone ? 0.55 : 0.64],
    [ride[1] + 0.04, 0.95],
    [driver[0], 0.45],
    [driver[1], 0.72],
    [far[1], 0.85],
    [near[1], 0.95],
    [door[0], 0.58],
    [door[1], 1.05],
    [lights[0], isPhone ? 0.62 : 0.72],
    [lights[1], 0.78],
  ];
}

function move<Shot>(from: Shot, to: Shot, start: number, end: number): Move<Shot> {
  return { from, to, start, end };
}

function streetMovesOf({
  app,
  stall,
  load,
  ride,
  driver,
  far,
}: Moments): readonly Move<StreetShot>[] {
  return [
    move("glass", "app", 0.05, app[0]),
    move("app", "app-closer", ...app),
    move("app-closer", "stall", app[1], stall[0]),
    move("stall", "stall-closer", ...stall),
    move("stall-closer", "seat", stall[1], load),
    move("seat", "ride", load, ride[0]),
    move("ride", "driver", ride[1] + 0.07, driver[0]),
    move("driver", "driver-closer", ...driver),
    move("driver-closer", "under-the-road", driver[1] + 0.04, far[0]),
  ];
}

function hillMovesOf(
  { ride, driver, far, near, door, lights, end }: Moments,
  isPhone: boolean,
): readonly Move<HillShot>[] {
  const overRoof = mix(...lights, 0.62);
  return [
    move("before", "driver", ride[1], driver[0]),
    move("driver", "driver-closer", ...driver),
    move("driver-closer", "far", driver[1], far[0]),
    move("far", "near", far[1], near[0]),
    move("near", "door", near[1], door[0]),
    move("door", "door-closer", ...door),
    move("door-closer", "lights", door[1], lights[0]),
    ...(isPhone
      ? [
          move<HillShot>("lights", "roof", lights[0] + 0.46, overRoof),
          move<HillShot>("roof", "last-light", overRoof, lights[1] - 0.06),
        ]
      : [move<HillShot>("lights", "last-light", ...lights)]),
    move("last-light", "end", lights[1], end),
  ];
}

export function stillTime(place: number, stops: readonly Stop[]): number {
  return stops[Math.round(clamp(place, 0, stops.length - 1))]?.at ?? 0;
}
