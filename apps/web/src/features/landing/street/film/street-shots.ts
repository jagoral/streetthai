import { aim, closer, type Aim, type Camera, type Shot } from "./camera.ts";
import type { FilmWindow } from "./film-window.ts";
import { middleOf } from "./numbers.ts";
import { wordPlaces, type Road } from "./road.ts";
import { smoothPath } from "./smooth-path.ts";
import { cart, glassFoot, glassOnCounterX, glassSea } from "./street-places.ts";
import type { FilmTimes, StreetShot } from "./times.ts";

export interface StreetShots {
  readonly shots: Readonly<Record<StreetShot, Shot>>;
  readonly whole: Camera;
}

export function streetShots(room: FilmWindow, times: FilmTimes, road: Road): StreetShots {
  const { width, height, unit, isPhone, isLow, seaTop, glassZoom, barHeight } = room;
  const at = (view: Aim) => aim(room, view);
  const seaHeight = cart.top - (glassFoot - glassSea);
  const last = road.groundAt(road.stopAfterPin);
  const horizon = isLow ? (width / height > 0.62 ? 0.68 : 0.73) : 0.7;
  const rideZoom = isPhone
    ? Math.min(width / (5.2 * road.size), (height * horizon - (isLow ? 304 : 352) * unit) / 1090)
    : (width - 160 * unit) / (road.pin + 105 - road.start);
  const stallZoom = isPhone
    ? Math.min(
        (width * 0.955) / 980,
        (height * (isLow ? 0.87 : 0.805) - (isLow ? 198 : 164) * unit) / 1092,
      )
    : Math.min(0.71 * unit, (width * 0.5) / 980, (height * 0.955 - barHeight / 2 - 29) / 1102);
  const driverZoom = isPhone
    ? Math.min(
        width / 620,
        isLow ? (height * 0.965 - 384 * unit) / 575 : (height * 0.93 - 300 * unit) / 531,
      )
    : Math.min(1.38 * unit, (height * 0.905 - 82 * unit) / 530);
  const driver = isPhone
    ? { x: road.stopAfterPin + 185, left: width * 0.5, top: height * (isLow ? 0.965 : 0.93) }
    : { x: road.stopAfterPin + 470, left: width * 0.442, top: height * 0.905 };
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
        left: besideApp * width,
        top: height * 0.9,
        zoom: 3.82 * unit,
      });
  const stall = at({
    x: 450,
    y: 0,
    left: isPhone ? width / 2 : width * 0.28,
    top: height * (isPhone ? 0.945 : 0.955),
    zoom: stallZoom,
  });
  const atDriver = at({ ...driver, y: last, zoom: driverZoom });
  return {
    shots: {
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
        left: isPhone ? 0.5 : 0.28,
        top: isPhone ? 0.945 : 0.6,
      }),
      seat: isPhone
        ? at({ x: 1260, y: 0, left: width / 2, top: height * 0.8, zoom: width / 900 })
        : at({ x: 1240, y: 0, left: width * 0.56, top: height * 0.84, zoom: 0.92 * unit }),
      ride: isPhone
        ? alongWords({ room, times, road, zoom: rideZoom, horizon })
        : at({ x: road.start, y: 0, left: 80 * unit, top: height * 0.7, zoom: rideZoom }),
      driver: atDriver,
      "driver-closer": closer(room, atDriver, {
        by: isLow ? 1.02 : 1.035,
        left: 0.4,
        top: 0.1,
      }),
      "under-the-road": at({
        ...driver,
        y: last,
        top: height * (isPhone ? 1.4 : 1.5),
        zoom: driverZoom,
      }),
    },
    whole: at({
      x: road.start,
      y: 0,
      left: 24 * unit,
      top: height * (isLow ? 0.73 : 0.7),
      zoom: (width - 48 * unit) / (road.end + 170 - road.start),
    }),
  };
}

interface Along {
  readonly room: FilmWindow;
  readonly times: FilmTimes;
  readonly road: Road;
  readonly zoom: number;
  readonly horizon: number;
}

function alongWords({ room, times, road, zoom, horizon }: Along): (time: number) => Camera {
  const { ride } = times.moments;
  const word = wordPlaces(road.words);
  const half = room.width / 2 / zoom;
  const second = middleOf(word(1).start, word(1).end);
  const third = middleOf(word(2).start, word(2).end);
  const middle = smoothPath([
    [ride[0] - 0.3, road.start - 640 + half],
    [3.78, road.start - 600 + half],
    [4.08, second - 50],
    [4.46, second + 30],
    [4.78, third - 60],
    [4.92, third + 20],
    [5.34, road.pin + 160 - half],
    [ride[1], road.pin + 190 - half],
  ]);
  return (time) =>
    aim(room, {
      x: middle(time),
      y: 0,
      left: room.width / 2,
      top: room.height * horizon,
      zoom,
    });
}
