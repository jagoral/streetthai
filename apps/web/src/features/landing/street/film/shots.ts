import { appPlaces, type AppPlaces } from "./app-places.ts";
import { between, cameraAt, standing, type Camera } from "./camera.ts";
import type { FilmWindow } from "./film-window.ts";
import { hillShots } from "./hill-shots.ts";
import { tallNight, wideNight, type NightStreet } from "./night-street.ts";
import { clamp } from "./numbers.ts";
import type { Road } from "./road.ts";
import { streetShots } from "./street-shots.ts";
import type { FilmTimes } from "./times.ts";
import { wayAlongRoad, wayUphill, type Uphill } from "./vehicle-way.ts";

export interface Shots {
  readonly glass: Camera;
  readonly stall: Camera;
  readonly driver: Camera;
  readonly far: Camera;
  readonly door: Camera;
  readonly lights: Camera;
  readonly lastLight: Camera;
  readonly end: Camera;
  readonly wholeRide: Camera;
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
  const streetAt = (time: number) => cameraAt(street.shots, times.streetMoves, time);
  return {
    glass: standing(street.shots.glass, 0),
    stall: standing(street.shots.stall, 0),
    driver: standing(street.shots.driver, 0),
    far: hill.far,
    door: hill.door,
    lights: hill.lights,
    lastLight: hill["last-light"],
    end: hill.end,
    wholeRide: street.whole,
    streetAt,
    hillAt: (time) => cameraAt(hill, times.hillMoves, time),
    app: appPlaces(room),
    vehicleAt,
    uphillAt: wayUphill({ room, times, road, vehicleAt, closest: street.shots["driver-closer"] }),
    night,
  };
}

export function withWholeRide(camera: Camera, { wholeRide }: Shots, share: number): Camera {
  return share > 0.001 ? between(camera, wholeRide, clamp(share)) : camera;
}
