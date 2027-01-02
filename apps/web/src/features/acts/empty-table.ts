import { partsOfCat } from "./cat/cat-parts.ts";
import { CatActor } from "./cat/cat-actor.ts";
import { calm, type Pose } from "./cat/cat-pose.ts";
import { step, type Cue } from "./cat/springs.ts";
import type { TalkClock } from "../daily-talk/talk-clock.ts";
import { playOnce, type PartNow, type PartsScene } from "./parts-scene.ts";

/** Nothing lies on the table. The cat looks along it to both sides and shrugs: this time it has taken nothing. */
export class EmptyTableScene implements PartsScene {
  constructor() {
    this.#cat.set(waiting);
    this.#cat.standAfter([]);
    this.#cat.play(looksAndShrugs);
  }

  advance(ms: number): void {
    this.#left += ms / 1000;
    for (; this.#left >= step; this.#left -= step) this.#cat.advance();
  }

  get isStill(): boolean {
    return this.#cat.isStill;
  }

  parts(): ReadonlyMap<string, PartNow> {
    return partsOfCat(this.#cat);
  }

  readonly #cat = new CatActor({ bendsBoth: true });
  #left = 0;
}

/** Lets the cat of the picture `home/empty-table` look and shrug once. Its parts have to come into the page. */
export function playEmptyTable(within: Element, clock: TalkClock): () => void {
  const thing = '[data-slot="street-picture"] svg';
  return playOnce({ within, thing, scene: new EmptyTableScene(), wait: 700, clock });
}

/** In ms. Both paws are up, and the head lies to one side. */
export const shrugsAt = 3600;

const body = { ...calm, curl: -30 } as const satisfies Partial<Pose>;
const onTable = -25.5;

const waiting = {
  ...body,
  pitch: 0.2,
  rightX: 19,
  rightY: onTable,
  rightPin: 1,
  leftX: -19,
  leftY: onTable,
  leftPin: 1,
} as const satisfies Partial<Pose>;

const looksAndShrugs: readonly Cue[] = [
  { at: 0, to: { ...body, pitch: 0.8, headY: 1 }, quick: 16, swing: 0.8 },
  {
    at: 700,
    to: { yaw: 1, pitch: 0.45, lean: 11, hipX: 2, headX: 3, tilt: 6, ears: -3 },
    quick: 16,
    swing: 0.72,
  },
  { at: 800, to: { rightX: 33 }, quick: 12, swing: 0.9 },
  {
    at: 1600,
    to: { yaw: -1, lean: -11, hipX: -2, headX: -3, tilt: -6 },
    quick: 14,
    swing: 0.72,
  },
  { at: 1650, to: { rightX: 20 }, quick: 12, swing: 0.9 },
  { at: 1730, to: { leftX: -33 }, quick: 12, swing: 0.9 },
  { at: 2600, to: { ...body, squash: 1.03, headY: -1 }, quick: 16, swing: 0.75 },
  { at: 2640, to: { leftX: -20 }, quick: 14, swing: 0.9 },
  {
    at: 2950,
    to: { tilt: -11, squash: 0.98, headY: 1, pitch: -0.05, ears: 4 },
    quick: 18,
    swing: 0.7,
  },
  {
    at: 2970,
    to: { rightX: 29, rightY: -37, leftX: -29, leftY: -37 },
    quick: 18,
    swing: 0.62,
  },
  {
    at: 3900,
    to: { rightX: 23, leftX: -23, rightY: onTable, leftY: onTable },
    quick: 16,
    swing: 0.75,
  },
  { at: 3980, to: { tilt: 0, squash: 1.03, headY: -2, ears: 0 }, quick: 15, swing: 0.8 },
  {
    at: 4350,
    to: { headY: 7, squash: 0.9, hipY: 1, pitch: 0.25, tilt: 5, tail: 8 },
    quick: 13,
    swing: 0.52,
  },
  { at: 5200, look: { eyes: "shut" } },
  { at: 5310, look: { eyes: "open" } },
];
