import { clamp } from "./numbers.ts";
import { stillTime, type FilmTimes, type StopName } from "./times.ts";

export interface Places {
  readonly height: number;
  readonly length: number;
  readonly end: number;
  readonly marks: readonly number[];
  timeAt(scroll: number): number;
  placeOf(time: number): number;
  placeOfStop(name: StopName): number;
  stopAt(scroll: number): StopName | undefined;
  paceAt(scroll: number): number;
}

export function placesOf(times: FilmTimes, height: number, isStill: boolean): Places {
  const { stops, moments, toPlace, toTime, paceAt, timeOfStopOrEnd } = times;
  const placeOf = isStill
    ? (time: number) => nearestStop(time) * height
    : (time: number) => toPlace(time) * height;
  const end = placeOf(moments.last);
  const length = end + height;

  function nearestStop(time: number): number {
    return stops.reduce(
      (best, { at }, index) =>
        Math.abs(at - time) < Math.abs((stops[best]?.at ?? 0) - time) ? index : best,
      0,
    );
  }

  return {
    height,
    length,
    end,
    marks: [...stops.map(({ at }) => placeOf(at)), length],
    timeAt: (scroll) =>
      isStill ? stillTime(scroll / height, stops) : clamp(toTime(scroll / height), 0, moments.last),
    placeOf,
    placeOfStop: (name) =>
      placeOf(timeOfStopOrEnd(stops.some((stop) => stop.name === name) ? name : sceneOf(name))),
    stopAt: (scroll) => stops.find(({ at }) => Math.abs(placeOf(at) - scroll) < 3)?.name,
    paceAt: (scroll) => (scroll > end ? 1.3 : paceAt(toTime(scroll / height))) * height,
  };
}

function sceneOf(name: StopName): StopName {
  if (name === "roof" || name === "last-light") return "lights";
  return name.endsWith("-word") ? "ride" : name;
}
