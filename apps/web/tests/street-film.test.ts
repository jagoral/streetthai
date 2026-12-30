import { expect, test } from "vitest";
import { windowSeen, type WindowSeen } from "../src/features/landing/street/film/film-window.ts";
import { createPushes, type Way } from "../src/features/landing/street/film/pushes.ts";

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
  "a wheel that turns slowly but steadily for a second and a half": [
    [1, 1, 1, 1],
    range(0, 1500, 150).map((time) => ({ time, delta: 100 })),
  ],
  "a hard swipe whose tail comes in lumps while the page is busy": [
    [1],
    inLumps(swipe({ peak: 200, tail: 90 })),
  ],
  "a second swipe while the first one still runs out": [
    [1, 1],
    [...swipe({ peak: 90, tail: 30 }), ...swipe({ peak: 90, tail: 60, from: 480 })],
  ],
  "a change of mind": [
    [1, -1],
    [...swipe({ peak: 90, tail: 12 }), ...swipe({ peak: -90, tail: 40, from: 200 })],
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
