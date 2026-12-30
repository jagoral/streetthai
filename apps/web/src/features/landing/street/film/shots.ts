import { appPlaces, type AppPlaces } from "./app-places.ts";
import { cameraAt, type Camera } from "./camera.ts";
import type { FilmWindow } from "./film-window.ts";
import { hillShots } from "./hill-shots.ts";
import { tallNight, wideNight, type NightStreet } from "./night-street.ts";
import { pathToNearPin, pathToPin, type RidePath } from "./ride-path.ts";
import type { Road } from "./road.ts";
import { rideShot, streetShots } from "./street-shots.ts";
import type { FilmTimes } from "./times.ts";
import type { Seat } from "./vehicle.ts";
import { seatsOnTheWay, wayUphill, type Uphill } from "./vehicle-way.ts";

export interface Shots {
  readonly end: Camera;
  streetAt(time: number): Camera;
  hillAt(time: number): Camera;
  readonly app: AppPlaces;
  readonly path: RidePath;
  seatAt(time: number): Seat;
  uphillAt(time: number, hill: Camera): Uphill;
  readonly night: NightStreet;
}

export function placeCameras(room: FilmWindow, times: FilmTimes, road: Road): Shots {
  const ride = rideShot(room, road);
  const path = room.isPhone ? pathToNearPin(road, room, ride) : pathToPin(road);
  const seatAt = seatsOnTheWay(times, road, path);
  const street = streetShots(room, ride, path);
  const night = room.isPhone ? tallNight : wideNight;
  const hill = hillShots(room, night);
  const streetAt = (time: number) => cameraAt(street, times.streetMoves, time);
  return {
    end: hill.end,
    streetAt,
    hillAt: (time) => cameraAt(hill, times.hillMoves, time),
    app: appPlaces(room),
    path,
    seatAt,
    uphillAt: wayUphill({ room, times, seatAt, closest: street["driver-closer"] }),
    night,
  };
}
