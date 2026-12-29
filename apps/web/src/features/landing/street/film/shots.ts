import { appPlaces, type AppPlaces } from "./app-places.ts";
import { cameraAt, type Camera } from "./camera.ts";
import type { FilmWindow } from "./film-window.ts";
import { hillShots } from "./hill-shots.ts";
import { tallNight, wideNight, type NightStreet } from "./night-street.ts";
import type { Road } from "./road.ts";
import { streetShots } from "./street-shots.ts";
import type { FilmTimes } from "./times.ts";
import { wayAlongRoad, wayUphill, type Uphill } from "./vehicle-way.ts";

export interface Shots {
  readonly end: Camera;
  streetAt(time: number): Camera;
  hillAt(time: number): Camera;
  readonly app: AppPlaces;
  vehicleAt(time: number): number;
  uphillAt(time: number, hill: Camera): Uphill;
  readonly night: NightStreet;
}

export function placeCameras(room: FilmWindow, times: FilmTimes, road: Road): Shots {
  const vehicleAt = wayAlongRoad(room, times, road);
  const street = streetShots(room, times, road);
  const night = room.isPhone ? tallNight : wideNight;
  const hill = hillShots(room, night);
  const streetAt = (time: number) => cameraAt(street, times.streetMoves, time);
  return {
    end: hill.end,
    streetAt,
    hillAt: (time) => cameraAt(hill, times.hillMoves, time),
    app: appPlaces(room),
    vehicleAt,
    uphillAt: wayUphill({ room, times, road, vehicleAt, closest: street["driver-closer"] }),
    night,
  };
}
