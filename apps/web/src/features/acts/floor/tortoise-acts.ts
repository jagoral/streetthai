import type { Foot, TortoiseCue } from "./tortoise-actor.ts";

const untilNext = 430;
const order = [
  "near-back",
  "near-front",
  "far-back",
  "far-front",
] as const satisfies readonly Foot[];

/** It comes out of its shell, looks up at the riddle and sets off to the door. It gets not even half way, and sleeps. */
export const setsOff: readonly TortoiseCue[] = [
  ...comesOut(200),
  { at: 1250, to: { headTurn: -7, neck: 1.1 }, quick: 9, swing: 0.8 },
  { at: 1750, to: { headTurn: 0, neck: 1 }, quick: 9, swing: 0.9 },
  ...standsUp(1850),
  ...walks(3050, 10),
  { at: 7500, to: { neck: 1.3, headTurn: -7 }, quick: 7, swing: 0.8 },
  ...blinks(8150),
  { at: 8500, to: { neck: 1, headTurn: 4 }, quick: 7, swing: 0.9 },
  ...sitsDown(8800),
  ...goesIn(9600, 1),
];

/** It comes back from the door, looks at nobody and goes into its shell. */
export const comesBack: readonly TortoiseCue[] = [
  ...walks(450, 6),
  ...sitsDown(3350),
  { at: 4150, to: { headTurn: -5, neck: 1.05 }, quick: 9, swing: 0.8 },
  ...blinks(4700),
  { at: 5150, to: { headTurn: 2, neck: 0.96 }, quick: 8, swing: 0.9 },
  ...goesIn(5500, 1.35),
];

function comesOut(at: number): readonly TortoiseCue[] {
  return [
    { at, to: { neck: 0.42, headY: -1 }, quick: 9, swing: 0.9 },
    { at: at + 60, to: { tuck: 0.12 }, quick: 11, swing: 0.9 },
    ...blinks(at + 620),
    { at: at + 820, to: { neck: 1, headY: 0 }, quick: 10, swing: 0.75 },
  ];
}

function standsUp(at: number): readonly TortoiseCue[] {
  return [
    { at, to: { tuck: 0 }, quick: 14, swing: 0.9 },
    { at: at + 60, to: { y: 3.6, turn: 2, headY: 2, tall: 0.95 }, quick: 16, swing: 0.9 },
    { at: at + 300, to: { y: 0, turn: -8, headY: -1, tall: 1.02 }, quick: 11, swing: 0.7 },
    { at: at + 760, to: { y: -4, turn: 1.5, headY: 1, tall: 1 }, quick: 11, swing: 0.55 },
    { at: at + 1060, to: { y: -3.5, turn: 0, headY: 0 }, quick: 11, swing: 0.6 },
  ];
}

/** The head goes ahead with each step of a front foot. */
function walks(from: number, count: number): readonly TortoiseCue[] {
  const steps = Array.from({ length: count }, (_, i) => {
    const at = from + i * untilNext;
    const foot = order[i % order.length] ?? order[0];
    const step: TortoiseCue = { at, steps: { foot, by: 15, takes: 500 } };
    if (!foot.endsWith("front")) return [step];
    return [
      step,
      { at: at - untilNext * 0.55, to: { neck: 1.2, headTurn: 3 }, quick: 9, swing: 0.8 },
      { at: at + untilNext * 0.6, to: { neck: 1.02, headTurn: -1 }, quick: 7, swing: 0.9 },
    ];
  });
  return [{ at: from, walks: true }, ...steps.flat()];
}

function sitsDown(at: number): readonly TortoiseCue[] {
  return [
    { at, walks: false, to: { y: -1, turn: -7, headY: -1 }, quick: 10, swing: 0.7 },
    { at: at + 360, to: { y: 5, turn: 1, tall: 0.94, headY: 1 }, quick: 15, swing: 0.62 },
    { at: at + 640, to: { turn: 0, tall: 1 }, quick: 14, swing: 0.5 },
  ];
}

function goesIn(at: number, slowly: number): readonly TortoiseCue[] {
  return [
    { at, to: { neck: 0.45, headY: -1, headTurn: 0 }, quick: 9 / slowly, swing: 1 },
    { at: at + 480 * slowly, to: { neck: 0, headY: -3 }, quick: 11 / slowly, swing: 1 },
    { at: at + 560 * slowly, to: { tuck: 1, tall: 0.965 }, quick: 14, swing: 0.9 },
    { at: at + 860 * slowly, to: { tall: 1 }, quick: 15, swing: 0.45 },
  ];
}

function blinks(at: number): readonly TortoiseCue[] {
  return [
    { at, to: { eye: 0.1 }, quick: 60, swing: 1 },
    { at: at + 110, to: { eye: 1 }, quick: 60, swing: 1 },
  ];
}
