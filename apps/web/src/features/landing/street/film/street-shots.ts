import { aim, closer, type Aim, type Camera, type Shot } from "./camera.ts";
import type { FilmWindow } from "./film-window.ts";
import { pathToPin, type RidePath } from "./ride-path.ts";
import {
  overPhoneRoad,
  phoneEdge,
  phoneRoadZoom,
  roadTop,
  topOfRoadWords,
  zoomUnderTitle,
  type Road,
} from "./road.ts";
import { cart, glassFoot, glassOnCounterX, glassSea } from "./street-places.ts";
import type { StreetShot } from "./times.ts";

export type StreetShots = Readonly<Record<StreetShot, Shot>>;

const glassToBowl = 113;
const rightOfPalms = 72;

export function rideShot(room: FilmWindow, road: Road): Camera {
  const { width, height, unit, isPhone } = room;
  if (!isPhone) {
    const { x: pinX, size } = pathToPin(road).pin;
    const wide = Math.min(
      (width - 160 * unit) / (pinX + 15 * size - road.start),
      (width - 80 * unit - 10) / (pinX + rightOfPalms * size - road.start),
    );
    const high = zoomUnderTitle(room, road);
    const zoom = Math.min(wide, high);
    const spare = (zoom - high) * topOfRoadWords(road);
    const top = height * roadTop - Math.min(0.42 * spare, 60 * unit);
    return aim(room, { x: road.start, y: 0, left: 80 * unit, top, zoom });
  }
  const zoom = phoneRoadZoom(room);
  return aim(room, {
    x: road.start,
    y: road.base,
    left: phoneEdge * unit,
    top: overPhoneRoad(room) + 1.05 * road.size * zoom,
    zoom,
  });
}

export function streetShots(room: FilmWindow, ride: Camera, path: RidePath): StreetShots {
  const { width, height, unit, isPhone, isLow, seaTop, glassZoom, barHeight } = room;
  const at = (view: Aim) => aim(room, view);
  const seaHeight = cart.top - (glassFoot - glassSea);
  const stop = path.seatAt(path.last);
  const stallZoom = isPhone
    ? Math.min(
        (width * 0.955) / 980,
        (height * (isLow ? 0.87 : 0.805) - (isLow ? 226 : 176) * unit) / 1092,
      )
    : Math.min(0.655 * unit, (width * 0.47) / 980, (height * 0.955 - barHeight / 2 - 29) / 1102);
  const driverZoom = isPhone
    ? Math.min(
        width / 620,
        isLow ? (height * 0.965 - 384 * unit) / 575 : (height * 0.93 - 300 * unit) / 531,
      )
    : Math.min(1.38 * unit, (height * 0.905 - 82 * unit) / 530);
  const driver = isPhone
    ? { x: stop.x + 185, left: width * 0.5, top: height * (isLow ? 0.965 : 0.93) }
    : { x: stop.x + 470, left: width * 0.442, top: height * 0.905 };
  const besideApp = 0.475 - (405.5 * unit) / width;
  const app = isPhone
    ? at({
        x: glassOnCounterX,
        y: seaHeight,
        left: width * 0.5,
        top: height * 0.46,
        zoom: glassZoom * 1.25,
      })
    : at({
        x: glassOnCounterX,
        y: cart.top,
        left: Math.min(besideApp * width, glassToBowl * 3.82 * unit),
        top: height * 0.9,
        zoom: 3.82 * unit,
      });
  const stall = at({
    x: 450,
    y: 0,
    left: isPhone ? width / 2 : width * 0.275,
    top: height * (isPhone ? 0.945 : 0.955),
    zoom: stallZoom,
  });
  const atDriver = at({ ...driver, y: stop.y, zoom: driverZoom });
  return {
    glass: at({
      x: glassOnCounterX,
      y: seaHeight,
      left: width / 2,
      top: seaTop,
      zoom: glassZoom,
    }),
    app,
    "app-closer": closer(room, app, {
      by: 1.035,
      left: isPhone ? 0.5 : besideApp,
      top: isPhone ? 0.46 : 0.9,
    }),
    stall,
    "stall-closer": closer(room, stall, {
      by: isPhone ? 0.98 : 1.03,
      left: isPhone ? 0.5 : 0.275,
      top: isPhone ? 0.945 : 0.6,
    }),
    seat: isPhone
      ? at({ x: 1260, y: 0, left: width / 2, top: height * 0.8, zoom: width / 900 })
      : at({ x: 1240, y: 0, left: width * 0.56, top: height * 0.84, zoom: 0.92 * unit }),
    ride,
    driver: atDriver,
    "driver-closer": closer(room, atDriver, {
      by: isLow ? 1.02 : 1.035,
      left: 0.4,
      top: 0.1,
    }),
    "under-the-road": at({
      ...driver,
      y: stop.y,
      top: height * (isPhone ? 1.4 : 1.5),
      zoom: driverZoom,
    }),
  };
}
