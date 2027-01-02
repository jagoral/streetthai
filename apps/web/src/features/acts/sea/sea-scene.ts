import { Springs, step, type Cue, type Where } from "../cat/springs.ts";
import type { PartNow, PartsScene } from "../parts-scene.ts";
import { Script } from "../script.ts";

/**
 * A wave comes up the sand as far as the feet of the tortoise, and it lifts them without looking. It never lies in the
 * water, and the wave never comes near its head.
 */
export class SeaScene implements PartsScene {
  advance(ms: number): void {
    this.#left += ms / 1000;
    for (; this.#left >= step; this.#left -= step) {
      for (const cue of this.#script.advance(step * 1000)) this.#springs.aim(cue);
      this.#springs.advance();
      if (this.#springs.at("wave") > 0.9) this.#hasBeenWet = true;
    }
  }

  /** Somebody speaks: the water is gone within a blink, and the feet lie as before. */
  hurry(): void {
    this.#script = new Script();
    this.#springs.aim({ to: lying, quick: 46, swing: 1 });
  }

  get isStill(): boolean {
    return this.#script.isOver && this.#springs.isStill;
  }

  parts(): ReadonlyMap<string, PartNow> {
    const at = (name: Channel) => this.#springs.at(name);
    const turn = (name: Channel): PartNow => ({ transform: `rotate(${at(name).toFixed(2)})` });
    const wave = Math.max(0, Math.min(1.05, at("wave")));
    const edge = edgeOf(wave);
    const torso = {
      transform: `translate(0 ${(-at("bob")).toFixed(2)}) ${turn("torso").transform}`,
    };
    return new Map<string, PartNow>([
      ["water", { path: `${edge}V40H44Z`, seen: wave > 0.01 ? 1 : 0 }],
      ["foam", { path: edge, seen: Math.min(1, wave * 5) }],
      [
        "wet",
        {
          path: `${edgeOf(Math.max(wave, 0.97))}V43H44Z`,
          seen: this.#hasBeenWet ? Math.max(0, Math.min(1, at("wet"))) : 0,
        },
      ],
      ["back", torso],
      ["belly", torso],
      ["front", torso],
      ["head", turn("head")],
      ...(
        ["thigh-far", "shin-far", "foot-far", "thigh-near", "shin-near", "foot-near"] as const
      ).map((name) => [name, turn(name)] as const),
    ]);
  }

  readonly #springs = new Springs(channels, lying);
  #script = new Script(comesAndGoes);
  #hasBeenWet = false;
  #left = 0;
}

const channels = [
  "torso",
  "head",
  "thigh-near",
  "shin-near",
  "foot-near",
  "thigh-far",
  "shin-far",
  "foot-far",
  "bob",
  "wave",
  "wet",
] as const;

type Channel = (typeof channels)[number];

const lying: Where<Channel> = {
  torso: -72,
  head: 44,
  "thigh-near": -108,
  "shin-near": 60,
  "foot-near": 48,
  "thigh-far": -92,
  "shin-far": 22,
  "foot-far": 70,
  bob: 0,
  wave: 0,
  wet: 0,
};

const comesAndGoes: readonly Cue<Channel>[] = [
  { at: 0, to: { wave: 1 }, within: { ms: 820, speeds: "comes" } },
  { at: 120, to: { wet: 1 }, within: { ms: 760, speeds: "comes" } },
  { at: 250, to: { torso: -70, head: 46 }, quick: 20, swing: 0.8 },
  {
    at: 330,
    to: { "thigh-near": -142, "shin-near": 34, "foot-near": 18, torso: -79, head: 40, bob: 0.8 },
    quick: 17,
    swing: 0.62,
  },
  {
    at: 420,
    to: { "thigh-far": -126, "shin-far": 16, "foot-far": 34 },
    quick: 16,
    swing: 0.62,
  },
  { at: 900, to: { wave: 0 }, within: { ms: 1250, speeds: "goes" } },
  { at: 1150, to: { "foot-near": 30, "thigh-near": -138 }, quick: 12, swing: 0.6 },
  {
    at: 2050,
    to: { "thigh-near": -108, "shin-near": 60, "foot-near": 48, torso: -74, head: 43 },
    quick: 11,
    swing: 0.62,
  },
  {
    at: 2250,
    to: { "thigh-far": -92, "shin-far": 22, "foot-far": 70, torso: -72, head: 44, bob: 0 },
    quick: 11,
    swing: 0.6,
  },
  { at: 2300, to: { wet: 0 }, within: { ms: 2600, speeds: "goes" } },
];

/** A wide tongue of water that comes over the sand from the right, never further to the left than the knees. */
function edgeOf(far: number): string {
  const at = (y: number, by: number) => (y + by * far).toFixed(2);
  return `M44 ${at(45.2, 0.6)}Q50 ${at(45.2, 6)} 57 ${at(45, 9.5)}T71 ${at(44.3, 12)}T86 ${at(44, 13)}T112 ${at(44, 13)}`;
}
