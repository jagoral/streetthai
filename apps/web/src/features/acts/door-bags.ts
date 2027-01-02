import type { Point } from "./gecko-shapes.ts";
import { mix } from "./gecko-shapes.ts";

/** How three bags hang on the knob, each from the knob on. The one in front comes last. */
export const threeOnKnob = [
  [-29, 0],
  [29, 1],
  [0, 7],
] as const satisfies readonly Point[];

/** The knob of the Learner's door and the peg beside it, on the small wall of the gecko. */
export const knob: Point = [273, 158];
export const peg: Point = [213, 150];

/** How a bag hangs: how far over its place it still is, and how far it swings, in degrees. */
export interface HangingBag {
  readonly above: number;
  readonly swing: number;
}

/** In ms. After that nothing of it moves any more. */
export const fallTime = 2300;
export const comeTime = 3000;

/** An hour later: one bag after the other falls on the knob, and each one shakes those that hang there. */
export function bagsAt(ms: number): readonly HangingBag[] {
  return threeOnKnob.map(([x], i) => {
    const lands = landsAt(i);
    const left = (lands - ms) / fallsFor;
    const pushed = threeOnKnob.slice(i + 1).reduce((sum, _, later) => {
      const side = Math.sign(x) || 1;
      return sum + side * swing(ms, landsAt(i + 1 + later), 7);
    }, 0);
    return {
      above: left <= 0 ? 0 : highest * Math.min(1, left) * (2 - Math.min(1, left)),
      swing: swing(ms, lands, x === 0 ? 8 : -Math.sign(x) * 11) + pushed,
    };
  });
}

export interface FourthBag extends HangingBag {
  /** How far the door is open, from 0 to 1. */
  readonly open: number;
  /** How far it is from the door to the peg, from 0 to 1. Before it is behind the door. */
  readonly way: number;
}

/** The door opens by the breadth of a hand, and a fourth bag comes through it and takes the peg. */
export function fourthAt(ms: number): FourthBag {
  return {
    open: between(ms, 0, 380),
    way: between(ms, 380, 1500),
    above: overOthers * (1 - between(ms, 1060, 1560)),
    swing: swing(ms, 1400, -12),
  };
}

const landsAt = (bag: number) => 620 + bag * 330;
const fallsFor = 600;
/** From over the top of the wall, which on a laptop goes on above the picture. */
const highest = 440;
/** It comes over the bags on the knob, so that it never hides one of them. */
const overOthers = 54;

function between(ms: number, from: number, to: number): number {
  const k = Math.min(1, Math.max(0, (ms - from) / (to - from)));
  return k * k * (3 - 2 * k);
}

function swing(ms: number, from: number, size: number): number {
  const since = ms - from;
  return since <= 0 ? 0 : size * Math.exp(-since / 300) * Math.sin((since / 520) * 2 * Math.PI);
}

/** Where the fourth bag is hung up, on its way from behind the door to the peg. */
export function hookOf({ way, above }: FourthBag): Point {
  return [mix(behindDoor, peg[0], way), peg[1] - above];
}

const behindDoor = 290;
