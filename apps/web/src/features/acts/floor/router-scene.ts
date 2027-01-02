import { CatActor } from "../cat/cat-actor.ts";
import { calm, type Pose } from "../cat/cat-pose.ts";
import { partsOfCat } from "../cat/cat-parts.ts";
import { Hanging, step, type Cue } from "../cat/springs.ts";
import type { PartNow, PartsScene } from "../parts-scene.ts";

/** There is no signal, because the cat has found the warm place. It treads on the router and lies down on it. */
export class RouterScene implements PartsScene {
  constructor() {
    this.#cat.play(liesDown);
  }

  advance(ms: number): void {
    this.#left += ms / 1000;
    for (; this.#left >= step; this.#left -= step) {
      this.#cat.advance();
      const lie = this.#cat.at("lie");
      const breath = this.#cat.speed("squash") * 1.5;
      this.#aerials[0].follow(-7 - lie * 27 + breath);
      this.#aerials[1].follow(7 + lie * 31 - breath);
    }
  }

  get isStill(): boolean {
    return this.#cat.isStill && this.#aerials.every(({ speed }) => Math.abs(speed) < 0.3);
  }

  parts(): ReadonlyMap<string, PartNow> {
    const lie = this.#cat.at("lie");
    const [left, right] = this.#aerials;
    return new Map<string, PartNow>([
      ...partsOfCat(this.#cat),
      ["aerial-left", turn(left)],
      ["aerial-right", turn(right)],
      ...[0, 1, 2].map(
        (light) => [`light-${light}`, { seen: lie > 0.35 + light * 0.2 ? 0 : 1 }] as const,
      ),
    ]);
  }

  readonly #cat = new CatActor();
  readonly #aerials = [new Hanging(13, 0.3, -7), new Hanging(11, 0.3, 7)] as const;
  #left = 0;
}

function turn({ at }: Hanging): PartNow {
  return { transform: `rotate(${at.toFixed(2)})` };
}

const asleep = {
  ...calm,
  curl: -30,
  lie: 1,
  pitch: 0.35,
  tilt: -5,
  leftX: -29,
  leftY: -3.5,
  leftPin: 1,
  rightX: -13,
  rightY: -3.5,
  rightPin: 1,
} as const satisfies Partial<Pose>;

const treadsRight = {
  rightX: 11,
  rightY: -3,
  leftX: -13,
  leftY: -11,
  lean: 7,
  tilt: 5,
} as const satisfies Partial<Pose>;

const treadsLeft = {
  leftX: -11,
  leftY: -3,
  rightX: 13,
  rightY: -11,
  lean: -5,
  tilt: -5,
} as const satisfies Partial<Pose>;

const liesDown: readonly Cue[] = [
  {
    at: 0,
    to: { ...calm, pitch: 0.5, rightX: 9, rightY: -6, leftX: -9, leftY: -6 },
    quick: 20,
    swing: 0.8,
  },
  ...treads(450, treadsRight),
  ...treads(830, treadsLeft),
  ...treads(1210, treadsRight),
  {
    at: 1650,
    to: { squash: 1.06, headY: -2, pitch: -0.2, lean: 2, tilt: 0 },
    quick: 20,
    swing: 0.8,
  },
  {
    at: 1850,
    to: {
      rightX: asleep.rightX,
      leftX: asleep.leftX,
      rightY: -8,
      leftY: -8,
      leftPin: 1,
      rightPin: 1,
    },
    quick: 14,
    swing: 0.85,
  },
  {
    at: 1880,
    to: { ...asleep, rightY: -8, leftY: -8, headY: -3, tilt: 4, pitch: 0 },
    quick: 11,
    swing: 0.76,
  },
  { at: 2060, to: { rightY: asleep.rightY, leftY: asleep.leftY }, quick: 20 },
  { at: 2700, look: { eyes: "shut" } },
  {
    at: 2720,
    to: { headY: asleep.headY, pitch: asleep.pitch, tilt: asleep.tilt },
    quick: 12,
    swing: 0.6,
  },
  { at: 3300, to: { squash: 1.07 }, quick: 7, swing: 0.95 },
  { at: 3950, to: { squash: 1 }, quick: 6, swing: 0.95 },
];

function treads(at: number, paws: Partial<Pose>): readonly Cue[] {
  return [
    { at, to: paws, quick: 26, swing: 0.8 },
    { at: at + 130, to: { squash: 0.93, headY: 3 }, quick: 30, swing: 0.8 },
    { at: at + 260, to: { squash: 1.02, headY: 0 }, quick: 22, swing: 0.8 },
  ];
}
