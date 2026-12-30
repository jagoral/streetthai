import { readFileSync } from "node:fs";
import { createContentCatalog, type Voice } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { describe, expect, test } from "vitest";
import { isNightAt } from "../src/features/landing/street/film/bar.ts";
import { seenAt } from "../src/features/landing/street/film/camera.ts";
import {
  filmWindow,
  windowSeen,
  type WindowSeen,
} from "../src/features/landing/street/film/film-window.ts";
import { contrastLuminance, type Colour } from "../src/features/landing/street/film/light.ts";
import { createPushes, type Way } from "../src/features/landing/street/film/pushes.ts";
import {
  createRideWay,
  tripsAlong,
  type RideWay,
} from "../src/features/landing/street/film/ride-way.ts";
import { timesOf } from "../src/features/landing/street/film/said-lines.ts";
import { mapScenes } from "../src/features/landing/street/film/scene-map.ts";
import { layScenery } from "../src/features/landing/street/film/scenery.ts";
import { movesLayersWell, poseAt } from "../src/features/landing/street/film/tracks.ts";
import {
  backBumper,
  frontBumper,
  roofOf,
  type Seat,
} from "../src/features/landing/street/film/vehicle.ts";
import {
  loadStreet,
  saidWith,
  type StreetContent,
} from "../src/features/landing/street/street-content.ts";

const street = await loadStreet(createContentCatalog("internal", committedLibrary));
if (street === undefined) throw new RangeError("The library lacks a line of the first page.");

const windows = [
  { name: "a desktop", width: 1440, height: 900 },
  { name: "a phone", width: 390, height: 844 },
  { name: "a low phone", width: 390, height: 664 },
  { name: "a small phone", width: 360, height: 640 },
  { name: "a large phone", width: 430, height: 830 },
  { name: "a tablet", width: 820, height: 1180 },
  { name: "a phone held sideways", width: 844, height: 390 },
  { name: "a small laptop", width: 1280, height: 720 },
  { name: "a big screen", width: 2560, height: 1300 },
];

const wanted = 4.5;
const frame = 1 / 60;

const manSays = ridden(street, "male");
const rides = windows.flatMap((window) => [
  { ...window, content: street },
  { ...window, name: `${window.name}, said by a man`, content: manSays },
]);

describe.each(rides)("The film in the window of $name", ({ width, height, content }) => {
  const { times, shots, road, room, light } = layScenery({ width, height }, content);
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

  test("has a way for the tuk-tuk without a step, except where nobody sees it", () => {
    const { path } = shots;
    const camera = shots.streetAt(times.moments.ride[0]);
    const seen = seenAt(room, camera);
    const isSeen = ({ x, size }: Seat) =>
      seen.left(x + frontBumper * size) > 0 && seen.left(x - backBumper * size) < width;
    const seats = range(path.first, path.last, 1).map((place) => path.seatAt(place));
    const steps = seats
      .slice(1)
      .map((seat, index) => ({ seat, before: seats[index] ?? seat }))
      .filter(({ seat, before }) => isSeen(seat) || isSeen(before));
    expect(steps.length).toBeGreaterThan(0);
    for (const { seat, before } of steps) {
      expect(apart(seat.x, before.x)).toBeLessThan(1.01);
      expect(apart(seat.y, before.y)).toBeLessThan(7);
      expect(apart(seat.turn, before.turn)).toBeLessThan(0.6);
      expect(seat.size).toBe(before.size);
    }
    expect(seats.slice(-1).some(isSeen)).toBe(true);
  });

  test("shows the whole tuk-tuk where the ride begins and where it ends, and the pin beside it", () => {
    const { path } = shots;
    const camera = shots.streetAt(times.moments.ride[0]);
    const seen = seenAt(room, camera);
    for (const { x, size } of [path.first, path.last].map((place) => path.seatAt(place))) {
      expect(seen.left(x - backBumper * size)).toBeGreaterThan(0);
      expect(seen.left(x + frontBumper * size)).toBeLessThan(width);
    }
    const front = path.seatAt(path.last);
    const pin = seen.left(path.pin.x);
    expect(pin - 15 * path.pin.size * camera.zoom).toBeGreaterThan(
      seen.left(front.x + frontBumper * front.size) - 4,
    );
    expect(pin + 15 * path.pin.size * camera.zoom).toBeLessThan(width);
  });

  test("keeps the tuk-tuk under the words and every word inside the window", () => {
    const { path } = shots;
    const seen = seenAt(room, shots.streetAt(times.moments.ride[0]));
    const isSeen = (x: number) => seen.left(x) > -40 && seen.left(x) < width + 40;
    for (const { start, end, aside, down } of road.rows) {
      const own = road.words.filter((word) => word.start >= start - 1 && word.end <= end + 1);
      expect(own.length).toBeGreaterThan(0);
      const lowest = Math.max(
        ...own.flatMap(({ parts }) =>
          parts.map(({ sound }) => road.base + (/[gjpy]/.test(sound) ? 0.22 : 0) * road.size),
        ),
      );
      const seats = range(path.first, path.last, 20)
        .map((place) => path.seatAt(place))
        .filter(({ x, y }) => isSeen(x) && Math.abs(y - down - road.groundAt(x - aside)) < 1);
      expect(seats.length).toBeGreaterThan(10);
      const underWords = seats.filter((seat) =>
        own.some((word) => seat.x > word.start + aside - 200 && seat.x < word.end + aside + 200),
      );
      expect(Math.min(...underWords.map(roofOf))).toBeGreaterThan(lowest + down);
      expect(seen.left((own[0]?.start ?? 0) + aside)).toBeGreaterThan(8);
      expect(seen.left((own.at(-1)?.end ?? 0) + aside)).toBeLessThan(width - 8);
      const meaning = road.groundAt(end) + down;
      expect(seen.top(meaning)).toBeLessThan(height - 30);
    }
  });

  test("drives one tuk-tuk of one size, and ends at the pin that stands on its road", () => {
    const { path } = shots;
    const camera = shots.streetAt(times.moments.ride[0]);
    const seen = seenAt(room, camera);
    const seats = range(path.first, path.last, 10).map((place) => path.seatAt(place));
    expect(new Set(seats.map(({ size }) => size)).size).toBe(1);
    const outside = seats.filter(({ x }) => seen.left(x) < 0 || seen.left(x) > width);
    const jumps = seats.filter(({ x }, index) => Math.abs(x - (seats[index - 1]?.x ?? x)) > 60);
    expect(jumps).toHaveLength(road.rows.length - 1);
    expect(outside.length * 10 * camera.zoom).toBeLessThan(0.7 * width);
    const last = path.seatAt(path.last);
    expect(Math.abs(last.y - path.pin.y) * camera.zoom).toBeLessThan(6);
  });

  test("moves the tuk-tuk without a jump that anybody sees, whenever somebody leaves, comes back or taps", () => {
    const { path } = shots;
    const trips = tripsAlong(path, road.strokes);
    const voice = timesOf(content.lines.stop.said);
    const most = 0.05 * (path.last - path.first);
    const acts: readonly ((way: RideWay, since: number) => void)[] = [
      (way, since) => way.pass(Math.min(1, since / 2)),
      (way, since) => way.pass(-Math.min(1, since / 2)),
      (way, since) => way.pass(Math.max(0, 0.3 - Math.abs(since - 1) / 3)),
      (way, since) => since < frame && way.wait(),
      (way, since) => since < frame && way.rest(),
    ];
    for (const act of acts)
      for (const at of range(0, 3, 0.1)) {
        const way = createRideWay(path, trips);
        let before = { place: way.place, strength: way.strength };
        for (const now of range(0, 4.5, frame)) {
          if (now <= voice.length && now < at) way.hear(Math.floor(now / 0.05) * 0.05, voice);
          if (now >= at) act(way, now - at);
          way.run(frame);
          const { place, strength } = way;
          const seen = Math.min(strength, before.strength);
          expect(apart(place, before.place) * (seen > 0.35 ? 1 : 0)).toBeLessThan(most);
          expect(place).toBeGreaterThanOrEqual(path.first - 1);
          expect(place).toBeLessThanOrEqual(path.last + 1);
          before = { place, strength };
        }
      }
  });

  test("leaves the tuk-tuk at the pin when nothing may move and the line is over", () => {
    const { path } = shots;
    const voice = timesOf(content.lines.stop.said);
    const way = createRideWay(path, tripsAlong(path, road.strokes));
    for (const heard of range(0, voice.length + 0.1, 0.1)) {
      way.hear(Math.min(heard, voice.length), voice);
      way.settle();
      expect(way.place).toBe(path.last);
    }
    way.rest();
    way.settle();
    expect(way.place).toBe(path.last);
    way.wait();
    way.settle();
    expect(way.place).toBe(path.first);
  });

  test("shows the tuk-tuk on its road or at its goal, however fast somebody leaves", () => {
    const { path } = shots;
    const trips = tripsAlong(path, road.strokes);
    const voice = timesOf(content.lines.stop.said);
    for (const now of range(0.05, voice.length + path.parking, 0.1))
      for (const past of [...range(0.06, 0.3, 0.01), ...range(-0.3, -0.06, 0.01)]) {
        const way = createRideWay(path, trips);
        for (const heard of range(0, now, frame)) {
          if (heard <= voice.length) way.hear(heard, voice);
          else way.rest();
          way.run(frame);
        }
        const onRoad = way.place;
        way.pass(past);
        const isParking = past > 0 && onRoad >= path.straight;
        const goal = past > 0 ? path.last : path.first;
        expect(way.place).toBeGreaterThanOrEqual(isParking ? onRoad : goal);
        expect(way.place).toBeLessThanOrEqual(goal);
        way.pass(past > 0 ? 0.25 : -0.25);
        expect([way.place, way.strength]).toEqual([past > 0 ? path.last : path.first, 1]);
      }
    for (const place of range(path.straight, path.last, 5))
      expect(Math.abs(path.seatAt(place).turn)).toBeLessThan(1);
  });

  test("lets the words, the tones and their meanings go before the road moves", () => {
    const { path } = shots;
    const gone = map.timeAt(map.placeOf("ride") / map.gap + 0.1);
    const camera = [times.moments.ride[1], gone].map((time) => shots.streetAt(time));
    expect(camera[1]?.zoom).toBeCloseTo(camera[0]?.zoom ?? Number.NaN, 1);
    expect(path.last).toBeGreaterThan(path.straight);
  });

  test("brings the tuk-tuk to the pin with the voice, and keeps it there", () => {
    const { path } = shots;
    const way = createRideWay(path, tripsAlong(path, road.strokes));
    const voice = timesOf(content.lines.stop.said);
    const places: number[] = [];
    for (const now of range(0, 5, frame)) {
      if (now <= voice.length) way.hear(now, voice);
      else way.rest();
      way.run(frame);
      places.push(way.place);
    }
    expect(places).toEqual(places.toSorted((one, other) => one - other));
    expect(places.at(-1)).toBe(path.last);
    way.pass(0.3);
    way.pass(0);
    way.run(1);
    expect([way.place, way.strength]).toEqual([path.last, 1]);
  });
});

test("a window that is wider than high shows the street as on a laptop, however small it is", () => {
  for (const [width, height] of [
    [640, 360],
    [667, 375],
    [720, 450],
    [750, 340],
    [844, 340],
  ] as const)
    expect(filmWindow(width, height).isPhone).toBe(false);
  for (const [width, height] of [
    [360, 640],
    [430, 830],
    [600, 700],
    [820, 1180],
  ] as const)
    expect(filmWindow(width, height).isPhone).toBe(true);
});

test("a script moves the layers in WebKit, which leaves old pictures behind otherwise", () => {
  expect(movesLayersWell({ supports: always, isWebKit: true })).toBe(false);
  expect(movesLayersWell({ supports: always, isWebKit: false })).toBe(true);
  expect(movesLayersWell({ supports: never, isWebKit: false })).toBe(false);
});

function always(): boolean {
  return true;
}

function never(): boolean {
  return false;
}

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
  "a flick that starts gently, swells and fades": [
    [1],
    range(0, 1900, 16).map((time) => ({
      time,
      delta: 60 * Math.min(1, (time / 400) ** 2) * Math.exp(-Math.max(0, time - 480) / 420) + 1,
    })),
  ],
  "a wheel that turns slowly but steadily for a second and a half": [
    [1, 1, 1, 1],
    range(0, 1500, 150).map((time) => ({ time, delta: 100 })),
  ],
  "a hard swipe that runs out in whole pixels": [
    [1],
    swipe({ peak: 200, tail: 120 }).map(({ time, delta }) => ({
      time,
      delta: Math.max(1, Math.round(delta)),
    })),
  ],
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

function ridden(content: StreetContent, voice: Voice): StreetContent {
  const { stop } = content.lines;
  return {
    ...content,
    lines: { ...content.lines, stop: { ...stop, said: saidWith(stop, voice) } },
  };
}
