import { bezier } from "../bezier.ts";
import type { Channel } from "./cat-pose.ts";

/** One moment of an act. What it asks for begins from where the animal is then, with the speed that it has. */
export interface Cue<Name extends string = Channel> {
  /** In ms from the start of the act. */
  readonly at: number;
  readonly to?: Partial<Where<Name>>;
  /** How fast it follows. */
  readonly quick?: number;
  /** Below 1 it swings past what it aims at, and the lower the more. */
  readonly swing?: number;
  /** Goes there in exactly this time, in ms, such as in a jump, or as water does. */
  readonly within?: { readonly ms: number; readonly speeds: keyof typeof curves };
  /** A push from outside, in units a second. */
  readonly kick?: Partial<Where<Name>>;
  readonly look?: Partial<Look>;
  /** What happens to the things of the scene at this moment. */
  readonly does?: () => void;
  /** A small sign of life after the act. It doesn't happen when the act has to end at once. */
  readonly isExtra?: true;
}

/** Where each part of an animal is. */
export type Where<Name extends string> = Readonly<Record<Name, number>>;

/** What of the face changes at once. */
export interface Look {
  readonly eyes: "open" | "shut";
  readonly mouth: "smiles" | "says-oh";
}

/** The time of one step, in seconds. Steps are always equal, so the same act ends the same on every screen. */
export const step = 1 / 240;

/** Every part of a pose on a spring of its own. */
export class Springs<Name extends string = Channel> {
  constructor(names: readonly Name[], pose: Where<Name>) {
    this.#springs = new Map(names.map((name) => [name, new Spring(pose[name])]));
  }

  at(name: Name): number {
    return this.#spring(name).at;
  }

  speed(name: Name): number {
    return this.#spring(name).speed;
  }

  aim({
    to,
    quick = 18,
    swing = 0.75,
    within,
  }: Pick<Cue<Name>, "to" | "quick" | "swing" | "within">): void {
    for (const [name, value] of this.#entries(to))
      this.#spring(name).aim(value, quick, swing, within);
  }

  kick(push: Partial<Where<Name>>): void {
    for (const [name, value] of this.#entries(push)) this.#spring(name).speed += value;
  }

  /** Stands at once as this pose says. */
  set(pose: Partial<Where<Name>>): void {
    for (const [name, value] of this.#entries(pose)) this.#springs.set(name, new Spring(value));
  }

  /** Goes on to where everything aims already, quickly and without a swing. */
  hurry(): void {
    for (const spring of this.#springs.values()) spring.aim(spring.goal, 46, 1);
  }

  /** One step of time. */
  advance(): void {
    for (const spring of this.#springs.values()) spring.advance();
  }

  get isStill(): boolean {
    return [...this.#springs.values()].every((spring) => spring.isStill);
  }

  /** Takes away the last bit that nobody sees. */
  rest(): void {
    for (const spring of this.#springs.values()) spring.rest();
  }

  #spring(name: Name): Spring {
    const spring = this.#springs.get(name);
    if (spring === undefined) throw new NoSuchPartError(name);
    return spring;
  }

  #entries(pose: Partial<Where<Name>> = {}): readonly (readonly [Name, number])[] {
    return [...this.#springs.keys()].flatMap((name) => {
      const value = pose[name];
      return value === undefined ? [] : [[name, value] as const];
    });
  }

  readonly #springs: Map<Name, Spring>;
}

/** Something that hangs on a part that moves: it comes late and swings. */
export class Hanging {
  constructor(quick: number, swing: number, at = 0) {
    this.at = at;
    this.#quick = quick;
    this.#swing = swing;
  }

  at: number;
  speed = 0;

  follow(goal: number): number {
    const pull = this.#quick * this.#quick * (goal - this.at);
    this.speed += (pull - 2 * this.#swing * this.#quick * this.speed) * step;
    this.at += this.speed * step;
    return this.at;
  }

  readonly #quick: number;
  readonly #swing: number;
}

export class NoSuchPartError extends Error {
  override readonly name = "NoSuchPartError";

  constructor(part: string) {
    super(`The drawing has no part with the name ${part}.`);
  }
}

class Spring {
  constructor(at: number) {
    this.at = at;
    this.goal = at;
  }

  at: number;
  goal: number;
  speed = 0;

  get isStill(): boolean {
    const isThere = Math.abs(this.goal - this.at) < 0.004 && Math.abs(this.speed) < 0.06;
    return this.#way === undefined && isThere;
  }

  aim(goal: number, quick: number, swing: number, within?: Cue["within"]): void {
    this.goal = goal;
    this.#quick = quick;
    this.#swing = swing;
    this.#way = within && {
      from: this.at,
      done: 0,
      length: within.ms / 1000,
      curve: curves[within.speeds],
    };
  }

  advance(): void {
    if (this.#way !== undefined) return this.#goOnWay(this.#way);
    const pull = this.#quick * this.#quick * (this.goal - this.at);
    this.speed += (pull - 2 * this.#swing * this.#quick * this.speed) * step;
    this.at += this.speed * step;
  }

  rest(): void {
    this.at = this.goal;
    this.speed = 0;
  }

  #goOnWay(way: Way): void {
    way.done += step;
    const share = Math.min(1, way.done / way.length);
    const at = way.from + (this.goal - way.from) * way.curve(share);
    this.speed = (at - this.at) / step;
    this.at = at;
    if (share < 1) return;
    this.#way = undefined;
    this.speed = 0;
  }

  #quick = 18;
  #swing = 0.75;
  #way: Way | undefined;
}

interface Way {
  readonly from: number;
  done: number;
  readonly length: number;
  readonly curve: (share: number) => number;
}

const curves = {
  up: (share: number) => share * share,
  down: (share: number) => 1 - (1 - share) ** 2,
  evenly: (share: number) => share,
  comes: bezier(0.23, 1, 0.32, 1),
  goes: bezier(0.45, 0, 0.3, 1),
} as const satisfies Readonly<Record<string, Way["curve"]>>;
