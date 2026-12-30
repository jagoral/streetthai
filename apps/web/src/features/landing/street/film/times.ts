import { mix, type Span } from "./numbers.ts";

export const stopNames = [
  "glass",
  "app",
  "stall",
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
}

export function filmTimes(isPhone: boolean): FilmTimes {
  const moments = momentsOf(isPhone);
  return {
    moments,
    stops: stopsOf(moments, isPhone),
    streetMoves: streetMovesOf(moments),
    hillMoves: hillMovesOf(moments, isPhone),
  };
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
    { name: "roof", at: mix(...lights, 0.62) },
    { name: "last-light", at: lights[1] - 0.05 },
  ];
  return [...stops, ...onAPhone].toSorted((one, other) => one.at - other.at);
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
