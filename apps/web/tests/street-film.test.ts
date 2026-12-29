import { readFileSync } from "node:fs";
import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { describe, expect, test } from "vitest";
import { isNightAt } from "../src/features/landing/street/film/bar.ts";
import { windowSeen, type WindowSeen } from "../src/features/landing/street/film/film-window.ts";
import { contrastLuminance, type Colour } from "../src/features/landing/street/film/light.ts";
import { createPushes, type Way } from "../src/features/landing/street/film/pushes.ts";
import { vehicleSize } from "../src/features/landing/street/film/road.ts";
import { mapScenes } from "../src/features/landing/street/film/scene-map.ts";
import { layScenery } from "../src/features/landing/street/film/scenery.ts";
import { poseAt } from "../src/features/landing/street/film/tracks.ts";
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
  const map = mapScenes(times, height, false);

  test("has its scenes in rising order, one window apart, and tells the story forwards", () => {
    const at = times.stops.map((stop) => stop.at);
    expect(at).toEqual(at.toSorted((one, other) => one - other));
    expect(at.at(-1)).toBe(times.moments.last);
    expect(map.scenes.map(({ name }) => map.placeOf(name))).toEqual(
      map.scenes.map((_, index) => index * height),
    );
    let before = -1;
    for (const place of range(0, map.scenes.length - 1, 0.01)) {
      const time = map.timeAt(place);
      expect(time).toBeGreaterThanOrEqual(before);
      before = time;
    }
  });

  test("stands still at each scene, also without motion", () => {
    for (const scenes of [map, mapScenes(times, height, true)])
      for (const [index, { comes }] of scenes.scenes.entries())
        expect(scenes.timeAt(index)).toBe(comes);
  });

  test("has a logo that can be read on the sky of every scene", () => {
    for (const { name, at } of times.stops) {
      const logo = contrastLuminance(isNightAt(name) ? white : navy);
      expect(contrast(logo, contrastLuminance(light.skyAt(at)))).toBeGreaterThan(wanted);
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

  test("shows the whole tuk-tuk where the ride begins and where it ends", () => {
    for (const at of times.moments.ride) {
      const { x, zoom } = shots.streetAt(at);
      const left = (shots.vehicleAt(at) - x) * zoom + room.width / 2;
      expect(left).toBeGreaterThan(0);
      expect(left + 110 * vehicleSize * zoom).toBeLessThan(room.width);
    }
  });
});

function phoneSeen(height: number, before?: WindowSeen): WindowSeen {
  return windowSeen({ width: 393, height, tallest: height }, before, true);
}

interface Push {
  readonly time: number;
  readonly delta: number;
}

const pushesOf: Readonly<Record<string, readonly [Way[], readonly Push[]]>> = {
  "one notch of a wheel": [[1], [{ time: 0, delta: 100 }]],
  "a finger that only rests on the trackpad": [
    [],
    [
      { time: 0, delta: 1 },
      { time: 16, delta: -1 },
    ],
  ],
  "a soft swipe": [[1], swipe({ peak: 6, tail: 14 })],
  "a hard swipe with a long tail": [[1], swipe({ peak: 260, tail: 90 })],
  "a hard swipe whose tail comes in lumps while the page is busy": [
    [1],
    inLumps(swipe({ peak: 200, tail: 90 })),
  ],
  "one second of slow dragging": [
    [1],
    range(0, 1200, 16).map((time) => ({ time, delta: 9 + (time % 5) })),
  ],
  "a swipe back": [[-1], swipe({ peak: -80, tail: 40 })],
  "a second swipe while the first one still runs out": [
    [1, 1],
    [...swipe({ peak: 90, tail: 30 }), ...swipe({ peak: 90, tail: 60, from: 480 })],
  ],
  "a change of mind": [
    [1, -1],
    [...swipe({ peak: 90, tail: 12 }), ...swipe({ peak: -90, tail: 40, from: 200 })],
  ],
  "a wheel that turns for two and a half seconds": [
    [1, 1, 1],
    range(0, 2500, 60).map((time) => ({ time, delta: 100 })),
  ],
};

test.each(Object.entries(pushesOf))("%s counts as it was meant", (_, [meant, events]) => {
  const pushes = createPushes();
  const ways = events.flatMap(({ delta, time }) => pushes.read(delta, time) ?? []);
  expect(ways).toEqual(meant);
});

test("bars that come and go in a phone's browser leave the street as it is", () => {
  const first = phoneSeen(660);
  for (const height of [668, 701, 745, 773, 745, 660]) expect(phoneSeen(height, first)).toBe(first);
  const loadedWithoutBars = phoneSeen(773);
  const withBars = phoneSeen(660, loadedWithoutBars);
  expect(withBars.height).toBe(660);
  expect(phoneSeen(773, withBars)).toBe(withBars);
});

test("whoever turns the phone or resizes a window gets a street of that size", () => {
  const phone = windowSeen({ width: 393, height: 660, tallest: 745 }, undefined, true);
  const turned = windowSeen({ width: 852, height: 340, tallest: 340 }, phone, true);
  expect(turned).toEqual({ width: 852, height: 340, tallest: 408 });
  const wide = { width: 1440, height: 900, tallest: 900 };
  const lower = { width: 1440, height: 700, tallest: 700 };
  expect(windowSeen(lower, wide, false)).toEqual(lower);
});

test("a layer stands between its frames where the scroll stands between them", () => {
  const lies = { turn: 0, scale: 1, opacity: 1 };
  const frames = [
    { at: 1, x: 0, y: 40, ...lies },
    { at: 2, x: 100, y: 20, ...lies, opacity: 0 },
  ];
  expect(poseAt(frames, 1.25)).toEqual({ x: 25, y: 35, ...lies, opacity: 0.75 });
  expect([poseAt(frames, 0).x, poseAt(frames, 9).x]).toEqual([0, 100]);
});

test.each(["night-tall", "night-wide"])("%s has a light for every Topic", (drawing) => {
  const file = new URL(`${art}/${drawing}.svg`, import.meta.url);
  const lights = readFileSync(file, "utf8").match(/id="street-night-light-\d+"/g) ?? [];
  expect(lights.length).toBeGreaterThanOrEqual(street.topics.length);
});

const art = "../src/features/landing/street/film/art";

const white: Colour = [255, 255, 255];
const navy: Colour = [17, 45, 78];

interface Swipe {
  readonly peak: number;
  readonly tail: number;
  readonly from?: number;
}

function swipe({ peak, tail, from = 0 }: Swipe): readonly Push[] {
  return Array.from({ length: tail }, (_, step) => {
    const rises = Math.min(1, (step + 1) / 5);
    const falls = Math.exp(-Math.max(0, step - 5) / (tail / 4));
    return { time: from + step * 16, delta: peak * rises * falls };
  });
}

function inLumps(pushes: readonly Push[]): readonly Push[] {
  return pushes.flatMap((push, index) => {
    if (index < 25) return [push];
    if (index % 5 < 4) return [];
    const lump = pushes.slice(index - 4, index + 1);
    return [{ time: push.time, delta: lump.reduce((sum, { delta }) => sum + delta, 0) }];
  });
}

function range(from: number, to: number, step: number): readonly number[] {
  return Array.from({ length: Math.floor((to - from) / step) }, (_, index) => from + index * step);
}

function contrast(one: number, other: number): number {
  return Math.max(one, other) / Math.min(one, other);
}

function apart(one: number, other: number): number {
  return Math.abs(one - other);
}
