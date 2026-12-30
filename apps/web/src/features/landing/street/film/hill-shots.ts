import { aim, closer, type Aim, type Camera } from "./camera.ts";
import type { FilmWindow } from "./film-window.ts";
import type { NightStreet } from "./night-street.ts";
import type { HillShot } from "./times.ts";

export function hillShots(
  room: FilmWindow,
  night: NightStreet,
): Readonly<Record<HillShot, Camera>> {
  const { width, height, unit, isPhone, isLow, barHeight } = room;
  const endWords = Math.max(height * 0.1, barHeight) + 176 * unit + (height < 540 ? 130 : 100);
  const at = (view: Aim) => aim(room, view);
  const atNight = ({ x, y, zoom, ...place }: Aim) =>
    at({
      ...place,
      x: (x - night.houseX) / night.unitsPerDayUnit,
      y: (y - night.houseY) / night.unitsPerDayUnit,
      zoom: zoom * night.unitsPerDayUnit,
    });
  const nearZoom = isPhone ? (height * (isLow ? 0.8 : 0.89)) / 844 : (width * 0.535) / 260;
  const wordsOverDoor = (isLow ? 576 : 626) * unit + 2 * Math.max(0, 42 - 46 * unit);
  const doorZoom = isPhone
    ? Math.min(width / 124, (height * (isLow ? 0.97 : 0.93) - wordsOverDoor) / 106)
    : 4.8 * unit;
  const farZoom = isPhone ? width / 1250 : 0.4 * unit;
  const lampZoom = isPhone ? width / 139 : Math.max(1.5 * unit, width / 1010);
  const roofZoom = Math.min(lampZoom, height / 284);
  const isWide = width / height > 0.59;
  const isSquare = width / height > 0.8;
  const underWords = Math.max(height * 0.35, barHeight + 212 * unit);
  const driver = isPhone
    ? at({
        x: 55,
        y: 150,
        left: width * 0.82,
        top: height * (isLow ? 0.485 : 0.475),
        zoom: farZoom * 0.55,
      })
    : at({ x: 55, y: 150, left: width * 0.9, top: height * 0.69, zoom: 0.24 * unit });
  const door = isPhone
    ? at({ x: 66, y: 117, left: width * 0.5, top: height * (isLow ? 0.97 : 0.93), zoom: doorZoom })
    : at({ x: -136.4, y: 117, left: 60 * unit, top: height * 0.903, zoom: doorZoom });
  const lights = isPhone
    ? atNight({
        x: 26,
        y: 100,
        left: width * 0.1,
        top: height * (isWide ? 0.53 : 0.49),
        zoom: lampZoom,
      })
    : atNight({
        x: 720,
        y: 52,
        left: width * 0.5,
        top: height * (height < 540 ? 0.13 : 0.18),
        zoom: lampZoom,
      });
  return {
    before: isPhone
      ? at({ x: 55, y: 150, left: width * 1.6, top: height * 1.1, zoom: farZoom * 0.8 })
      : at({ x: 55, y: 150, left: width * 1.35, top: height * 0.86, zoom: 0.24 * unit }),
    driver,
    "driver-closer": closer(room, driver, { by: 1.06, left: 0.9, top: 0.69 }),
    far: isPhone
      ? at({ x: 55, y: 150, left: width * 0.7, top: height * 0.66, zoom: farZoom })
      : at({ x: 55, y: 150, left: width * 0.845, top: height * 0.572, zoom: farZoom }),
    near: isPhone
      ? at({ x: 55, y: 150, left: width * 0.62, top: height * 0.85, zoom: nearZoom })
      : at({ x: -150, y: 117, left: width * 0.41, top: height * 0.8, zoom: nearZoom }),
    door,
    "door-closer": closer(room, door, { by: isPhone ? 1.01 : 1.015, left: 0.08, top: 0.1 }),
    lights,
    roof: isPhone
      ? atNight({ x: 197, y: 21, left: width * 0.5, top: underWords, zoom: roofZoom })
      : lights,
    "last-light": isPhone
      ? atNight({
          x: 364,
          y: 100,
          left: width * (isSquare ? 0.85 : 0.9),
          top: height * (isSquare ? 0.56 : isWide ? 0.54 : 0.5),
          zoom: lampZoom,
        })
      : closer(room, lights, { by: 1.03, left: 0.5, top: 0.45 }),
    end: atNight({
      x: night.width / 2,
      y: night.height,
      left: width / 2,
      top: height + 1,
      zoom: isPhone
        ? Math.min(width / night.width, (height * 0.918 - 311 * unit) / 414)
        : Math.min(width / night.width, (height - endWords) / 365),
    }),
  };
}
