import { readFileSync } from "node:fs";
import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { describe, expect, test } from "vitest";
import { contrastLuminance, type Colour } from "../src/features/landing/street/film/light.ts";
import { placesOf } from "../src/features/landing/street/film/places.ts";
import { nudge, restingPlace } from "../src/features/landing/street/film/resting.ts";
import { vehicleSize } from "../src/features/landing/street/film/road.ts";
import { layScenery } from "../src/features/landing/street/film/scenery.ts";
import { inkOn, whiteReadsBetterBelow } from "../src/features/landing/street/film/scenes/bar.ts";
import { paleOn } from "../src/features/landing/street/film/scenes/tone-scene.ts";
import { loadStreet } from "../src/features/landing/street/street-content.ts";

const street = await loadStreet(createContentCatalog("internal", committedLibrary));
if (street === undefined) throw new RangeError("The library lacks a line of the first page.");

const windows = [
  { name: "a desktop", width: 1440, height: 900 },
  { name: "a phone", width: 390, height: 844 },
  { name: "a low phone", width: 390, height: 664 },
];

const wanted = 4.5;

describe.each(windows)("The film in the window of $name", ({ width, height }) => {
  const { times, shots, road, room, light } = layScenery({ width, height }, street);
  const { marks, end } = placesOf(times, height, false);
  const everyPlace = range(0, end, 7).filter((from) =>
    marks.every((mark) => apart(mark, from) > 2),
  );

  test("has its stops in rising order, and none after its end", () => {
    const at = times.stops.map((stop) => stop.at);
    expect(at).toEqual(at.toSorted((one, other) => one - other));
    expect(at.at(-1)).toBe(times.moments.last);
    expect(marks).toEqual(marks.toSorted((one, other) => one - other));
  });

  test.each([1, -1])("plays on to the next stop from any place, in the direction %i", (way) => {
    for (const from of everyPlace) {
      const place = restingPlace({ from, places: marks, way, pushed: way * 300 }) ?? Number.NaN;
      expect(marks).toContain(place);
      expect(Math.sign(place - from)).toBe(way);
      const between = marks.filter(
        (mark) => mark > Math.min(from, place) && mark < Math.max(from, place),
      );
      expect(between).toEqual([]);
    }
  });

  test("has words that can be read on the sky of every hour", () => {
    const { driver, near, door } = times.moments;
    for (const time of range(driver[1], near[1], 0.005)) {
      const sky = contrastLuminance(light.skyAt(time));
      expect(contrast(contrastLuminance(rgbOf(paleOn(sky))), sky)).toBeGreaterThan(wanted);
    }
    for (const time of range(near[1], door[1], 0.005)) {
      const sky = contrastLuminance(light.skyAt(time));
      const isNight = sky < whiteReadsBetterBelow;
      const logo = isNight
        ? contrastLuminance([255, 255, 255])
        : contrastLuminance(rgbOf(inkOn(sky, false)));
      expect(contrast(logo, sky)).toBeGreaterThan(wanted);
    }
  });

  test("goes back after a nudge, and on after a push", () => {
    for (const mark of marks.slice(1, -1))
      for (const way of [1, -1]) {
        const from = mark + way * (nudge - 5);
        const near = { from, places: marks, way };
        expect(restingPlace({ ...near, pushed: way * (nudge - 5) })).toBe(mark);
        expect(restingPlace({ ...near, pushed: way * (nudge + 20) })).not.toBe(mark);
      }
  });

  test("stays on a stop, and everywhere below the film", () => {
    for (const from of [...marks, end + height + 500])
      expect(restingPlace({ from, places: marks, way: 1, pushed: 300 })).toBeUndefined();
  });

  test("finds the time of each place and the place of each time", () => {
    let before = -1;
    for (const time of range(0, times.moments.last, 0.01)) {
      const place = times.toPlace(time);
      expect(place).toBeGreaterThan(before);
      expect(times.toTime(place)).toBeCloseTo(time, 9);
      before = place;
    }
  });

  test("has a road without a step under the tuk-tuk, which never goes back", () => {
    const front = 90 * vehicleSize;
    const seatAt = (time: number) => {
      const x = shots.vehicleAt(time);
      const y = road.groundAt(x);
      return { x, y, slope: Math.atan2(road.groundAt(x + front) - y, front) };
    };
    let before = seatAt(2.42);
    for (const time of range(2.42, times.moments.far[0], 0.002)) {
      const { x, y, slope } = seatAt(time);
      const driven = x - before.x;
      expect(driven).toBeGreaterThanOrEqual(-0.001);
      expect(apart(y, before.y)).toBeLessThanOrEqual(3 * driven + 0.01);
      expect(apart(slope, before.slope)).toBeLessThanOrEqual(0.01 * driven + 0.001);
      before = { x, y, slope };
    }
  });

  test("shows the whole tuk-tuk at each stop of the ride", () => {
    const rideStops = times.stops.filter(({ name }) => /word|ride/.test(name));
    for (const { at } of rideStops) {
      const { x, zoom } = shots.streetAt(at);
      const left = (shots.vehicleAt(at) - x) * zoom + room.width / 2;
      expect(left).toBeGreaterThan(0);
      expect(left + 110 * vehicleSize * zoom).toBeLessThan(room.width);
    }
  });
});

test.each(["night-tall", "night-wide"])("%s has a light for every Topic", (drawing) => {
  const file = new URL(`${art}/${drawing}.svg`, import.meta.url);
  const lights = readFileSync(file, "utf8").match(/id="street-night-light-\d+"/g) ?? [];
  expect(lights.length).toBeGreaterThanOrEqual(street.topics.length);
});

const art = "../src/features/landing/street/film/art";

function range(from: number, to: number, step: number): readonly number[] {
  return Array.from({ length: Math.floor((to - from) / step) }, (_, index) => from + index * step);
}

function rgbOf(written: string): Colour {
  const [red = 0, green = 0, blue = 0] = (written.match(/\d+/g) ?? []).map(Number);
  return [red, green, blue];
}

function contrast(one: number, other: number): number {
  return Math.max(one, other) / Math.min(one, other);
}

function apart(one: number, other: number): number {
  return Math.abs(one - other);
}
