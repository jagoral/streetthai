import { armsAround, armsDown, calm, type Pose } from "./cat/cat-pose.ts";
import type { Cue } from "./cat/springs.ts";
import { places, type HeldThing } from "./held-thing.ts";

/** Two paws on the edge, two ears, two eyes. Then it is up. */
export function comesUp(): readonly Cue[] {
  return [
    { at: 40, to: { rightY: -2.5 }, quick: 40, swing: 0.55 },
    { at: 110, to: { leftY: -2.5 }, quick: 40, swing: 0.55 },
    { at: 150, to: { rootY: 41, pitch: -0.3 }, quick: 20, swing: 0.62 },
    { at: 330, to: { yaw: 0.8 }, quick: 26, swing: 0.7 },
    { at: 560, to: { yaw: -0.1, pitch: 0.2, rootY: 48, hipY: 2 }, quick: 28, swing: 0.8 },
    {
      at: 690,
      to: { rootY: -7, squash: 1.14, hipY: 0, pitch: -0.3, yaw: 0, ears: 6 },
      quick: 21,
      swing: 0.8,
    },
    { at: 700, to: { rightY: -6, leftY: -6 }, quick: 20 },
    {
      at: 790,
      to: { rightX: 22, rightY: -40, rightPin: 0, leftX: -22, leftY: -40, leftPin: 0 },
      quick: 26,
      swing: 0.7,
    },
    { at: 880, to: { rootY: 0 }, within: { ms: 110, speeds: "up" } },
    {
      at: 985,
      to: { squash: 0.84, hipY: 2, headY: 4, pitch: 0.4, ears: 0 },
      quick: 44,
      swing: 0.7,
    },
    { at: 1000, to: armsDown, quick: 22, swing: 0.6 },
    { at: 1080, to: calm, quick: 22, swing: 0.48 },
  ];
}

/** How long it takes to come up, until it can do something else. */
export const comingUp = 1250;

/** Behind the table, with its paws under the edge. */
export const behindTable = {
  rootY: 66,
  rightX: 16,
  rightY: 14,
  rightPin: 1,
  leftX: -16,
  leftY: 14,
  leftPin: 1,
} as const satisfies Partial<Pose>;

/** It shakes its head with its whole body, touches the thing, leans in and sends it back. */
export function sendsBack(thing: HeldThing): readonly Cue[] {
  const { isHeld } = thing;
  const arms = isHeld ? armsAround : armsDown;
  const reaches = isHeld ? {} : { rightX: 28.5, rightY: -17 };
  return [
    begins(arms),
    {
      at: 0,
      to: { yaw: 0.6, pitch: 0.45, tilt: 6, lean: -4, hipY: 2, squash: 0.95, headY: 2 },
      quick: 30,
      swing: 0.8,
      does: () => !isHeld && !thing.isOffered && thing.slideTo("offered", 0.3),
    },
    {
      at: 170,
      to: {
        yaw: -1,
        pitch: -0.1,
        tilt: -11,
        headX: -4,
        headY: 0,
        lean: -5,
        hipY: 0,
        squash: 1,
      },
      quick: 36,
      swing: 0.62,
    },
    { at: 330, to: { yaw: 0.95, tilt: 8, headX: 3.5, lean: 3 }, quick: 36, swing: 0.62 },
    { at: 490, to: { yaw: -0.9, tilt: -8, headX: -3, lean: -4 }, quick: 36, swing: 0.62 },
    {
      at: 610,
      to: isHeld ? armsAround : { rightPin: 1, rightX: 17, rightY: -32, leftX: -15, leftY: -16 },
      quick: 30,
      swing: 0.8,
    },
    {
      at: 630,
      to: {
        yaw: 0.45,
        pitch: 0.2,
        tilt: -5,
        headX: -1,
        lean: -9,
        hipX: -2,
        hipY: 1.5,
        squash: 0.97,
      },
      quick: 28,
      swing: 0.8,
    },
    {
      at: 740,
      to: { ...reaches, lean: 3, hipX: 1, tilt: 3, pitch: 0.4 },
      quick: 46,
      swing: 0.9,
    },
    {
      at: 850,
      to: {
        rightPin: 1,
        rightX: 41,
        rightY: -15,
        leftX: isHeld ? 8 : -16.5,
        leftY: isHeld ? -22 : -14.5,
        lean: 25,
        hipX: 5,
        hipY: 0,
        squash: 1.05,
        headX: 3,
        tilt: -3,
      },
      quick: 32,
      swing: 0.75,
      does: () => (isHeld ? thing.slideTo("sentBack", 0.48) : thing.letPush()),
    },
    { at: 1040, to: { yaw: -1, pitch: -0.35, tilt: -10, headX: -3 }, quick: 28, swing: 0.6 },
    {
      at: 1090,
      to: { lean: -3, hipX: 0, squash: 1, rightX: 25, rightY: -24 },
      quick: 19,
      swing: 0.65,
    },
    { at: 1110, to: { tail: 14, curl: 5 }, quick: 22, swing: 0.5 },
    { at: 1160, to: armsDown, quick: 15, swing: 0.8 },
    { at: 1420, to: calm, quick: 18, swing: 0.7 },
  ];
}

/** With less motion: the paw lies on the thing, and the face is turned away. */
export const refuses: Cue = {
  at: 0,
  to: {
    rightPin: 1,
    rightX: 28.5,
    rightY: -17,
    leftX: -15,
    leftY: -15,
    lean: 6,
    hipX: 1,
    yaw: -1,
    pitch: -0.3,
    tilt: -10,
    headX: -3,
    tail: 10,
  },
};

/** It throws an arm over the thing, pulls it in and squeezes it. When the thing lies far away, it hops there and back. */
export function hugs(thing: HeldThing): readonly Cue[] {
  if (thing.isHeld || thing.isGripped) return hugsAgain;
  const far = thing.restsAt - places.offered;
  const isFar = far > 6;
  const there = isFar ? 300 : 0;
  const back = there + (isFar ? 330 : 0);
  return [
    begins(armsDown),
    ...(isFar ? hop(70, far, 230, 13) : []),
    {
      at: there,
      to: {
        lean: -7,
        hipY: 1.5,
        squash: 0.95,
        yaw: 0.65,
        pitch: 0.2,
        wide: 1.14,
        headX: -1,
        rightPin: 1,
        rightX: far + 17,
        rightY: -33,
      },
      quick: 32,
    },
    {
      at: there + 140,
      to: {
        lean: 27,
        hipX: 5,
        hipY: 0,
        squash: 1.05,
        rightX: far + 45,
        rightY: -30.5,
        leftX: -3,
        leftY: -20,
        tilt: -3,
        yaw: 0.8,
        pitch: 0.35,
        headX: 2,
      },
      quick: 36,
    },
    {
      at: there + 295,
      to: {
        lean: -6,
        hipX: 0,
        rightX: far + 8,
        rightY: -24,
        headX: 0,
        yaw: 0.3,
        leftX: -14,
        leftY: -18,
      },
      quick: 27,
      swing: 0.85,
      does: () => thing.grab(),
    },
    { at: there + 455, to: armsAround, quick: 30, swing: 0.8, does: () => thing.hold() },
    {
      at: there + 540,
      to: {
        lean: 0,
        squash: 0.9,
        tilt: -14,
        pitch: 0.45,
        headY: 3.5,
        yaw: 0.2,
        headX: 1,
        hipY: 1,
        wide: 1,
        tail: 14,
        curl: 10,
      },
      quick: 26,
      swing: 0.52,
      look: { eyes: "shut" },
    },
    ...(isFar ? hop(there + 640, 0, 240, 10) : []),
    {
      at: back + 800,
      to: { squash: 0.97, tilt: -11, hipY: 1, tail: 0, curl: 4 },
      quick: 17,
      swing: 0.55,
    },
  ];
}

/** It looks up at what falls. Only the largest pile is taller than the cat itself, and nobody had told it. */
export function looksUp(size: number, largest: number, isHolding: boolean): readonly Cue[] {
  const isTooTall = size >= largest;
  const isTall = size > 5;
  const ends: readonly Cue[] = isTooTall
    ? [
        { at: 640, to: { pitch: -1, wide: 1.1, lean: 1, headY: -1 }, quick: 22, swing: 0.8 },
        {
          at: 830,
          to: {
            lean: -14,
            hipX: -1,
            headX: -1.5,
            headY: 0,
            pitch: -1,
            yaw: 0.6,
            tilt: -7,
            wide: 1.34,
            ears: -10,
            squash: 1.1,
            puff: 1.5,
            tail: -16,
            curl: -12,
          },
          quick: 34,
          swing: 0.42,
          look: { mouth: "says-oh" },
        },
        {
          at: 1180,
          to: { lean: -10, headY: 1, squash: 1.02, wide: 1.26, headX: -1, puff: 1.35 },
          quick: 15,
          swing: 0.7,
        },
      ]
    : [
        {
          at: 620,
          to: { lean: 2, wide: 1.06, pitch: isTall ? -0.35 : 0.1, yaw: 0.6, tilt: 3 },
          quick: 17,
          swing: 0.6,
        },
      ];
  return [
    begins(isHolding ? armsAround : armsDown),
    {
      at: 0,
      to: { pitch: -0.9, yaw: 0.55, tilt: 5, ears: -5, lean: -2, squash: 1.02, wide: 1.1 },
      quick: 30,
      swing: 0.6,
    },
    {
      at: 330,
      to: { pitch: isTooTall ? -0.5 : isTall ? -0.1 : 0.35, yaw: 0.85, squash: 0.97 },
      quick: 20,
      swing: 0.7,
    },
    ...ends,
  ];
}

/** Up a little, down with its weight, and back. */
export function nods(isHolding: boolean): readonly Cue[] {
  return [
    {
      at: 0,
      to: {
        rootX: 0,
        rootY: 0,
        ...calm,
        ...(isHolding ? armsAround : armsDown),
        pitch: -0.35,
        headY: -2.2,
        squash: 1.03,
      },
      quick: 42,
      swing: 0.8,
      look: isHolding ? { mouth: "smiles" } : atEase,
    },
    {
      at: 85,
      to: { pitch: 1.05, headY: 6.5, squash: 0.93, lean: 2, tilt: 2 },
      quick: 40,
      swing: 0.6,
    },
    { at: 265, to: calm, quick: 24, swing: 0.5 },
  ];
}

/** Stands up and lets its arms hang. */
export const standsUp: Cue = {
  at: 0,
  to: { rootX: 0, rootY: 0, ...calm, ...armsDown },
  quick: 22,
  swing: 0.8,
  look: { eyes: "open", mouth: "smiles" },
};

const atEase = { eyes: "open", mouth: "smiles" } as const;

const hugsAgain: readonly Cue[] = [
  {
    at: 0,
    to: { rootX: 0, rootY: 0, ...calm, ...armsAround, squash: 1.05, lean: -3 },
    quick: 28,
    look: { mouth: "smiles" },
  },
  {
    at: 130,
    to: { squash: 0.9, tilt: -13, pitch: 0.4, headY: 3, yaw: 0.2 },
    quick: 26,
    swing: 0.5,
    look: { eyes: "shut" },
  },
  {
    at: 430,
    to: { squash: 0.97, tilt: -11, lean: 0, hipY: 1, pitch: 0.45, headX: 1, headY: 3.5, curl: 4 },
    quick: 18,
    swing: 0.6,
  },
];

function begins(arms: Partial<Pose>): Cue {
  return {
    at: 0,
    to: { rootX: 0, rootY: 0, ...calm, ...arms },
    quick: 21,
    swing: 0.8,
    look: atEase,
  };
}

/** A hop to this place, as far to the side, in this time and this high. */
function hop(at: number, to: number, ms: number, high: number): readonly Cue[] {
  return [
    { at: at - 70, to: { hipY: 3, squash: 0.88 }, quick: 40 },
    { at, to: { rootX: to }, within: { ms, speeds: "evenly" } },
    { at, to: { rootY: -high }, within: { ms: ms / 2, speeds: "down" } },
    { at, to: { hipY: 0, squash: 1.08 }, quick: 40 },
    { at: at + ms / 2, to: { rootY: 0 }, within: { ms: ms / 2, speeds: "up" } },
    { at: at + ms, to: { squash: 0.88 }, quick: 40, swing: 0.6 },
  ];
}
