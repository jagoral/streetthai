import type { StreetContent } from "../street-content.ts";
import { filmWindow, type FilmWindow } from "./film-window.ts";
import { lightOf, type Light } from "./light.ts";
import { layRoad, type Road } from "./road.ts";
import { placeCameras, type Shots } from "./shots.ts";
import { filmTimes, type FilmTimes } from "./times.ts";

export interface Scenery {
  readonly room: FilmWindow;
  readonly times: FilmTimes;
  readonly road: Road;
  readonly shots: Shots;
  readonly light: Light;
}

export interface WindowSize {
  readonly width: number;
  readonly height: number;
}

export function layScenery({ width, height }: WindowSize, { lines }: StreetContent): Scenery {
  const room = filmWindow(width, height);
  const times = filmTimes(room.isPhone);
  const road = layRoad(lines.stop.said.syllables, room.isPhone);
  return {
    room,
    times,
    road,
    shots: placeCameras(room, times, road),
    light: lightOf(times.moments),
  };
}
