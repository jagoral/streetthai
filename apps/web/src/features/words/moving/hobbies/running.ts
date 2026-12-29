import type { Limb, Stance, StanceKey } from "./body.tsx";

const ahead: Limb = [-58, 58];
const push: Limb = [38, 22];
const fold: Limb = [6, 96];
const land: Limb = [-26, 14];

const strides: readonly Stance[] = [
  {
    up: 4,
    nearLeg: ahead,
    farLeg: push,
    nearArm: [46, -84],
    farArm: [-52, -72],
    nearFoot: -8,
    farFoot: 28,
  },
  {
    up: 0,
    nearLeg: land,
    farLeg: fold,
    nearArm: [20, -84],
    farArm: [-24, -80],
    nearFoot: 0,
    farFoot: 40,
  },
  {
    up: 4,
    nearLeg: push,
    farLeg: ahead,
    nearArm: [-52, -72],
    farArm: [46, -84],
    nearFoot: 28,
    farFoot: -8,
  },
  {
    up: 0,
    nearLeg: fold,
    farLeg: land,
    nearArm: [-24, -80],
    farArm: [20, -84],
    nearFoot: 40,
    farFoot: 0,
  },
];

/** Runs for `times` strides, `every` milliseconds each, with the same lean. */
export function runs(times: number, every: number, more: Stance, from = 0): StanceKey[] {
  return Array.from({ length: times }, (_, turn) =>
    strides.map((stance, index): StanceKey => [
      from + turn * every + (index * every) / strides.length,
      { ...more, ...stance },
      "linear",
    ]),
  ).flat();
}
