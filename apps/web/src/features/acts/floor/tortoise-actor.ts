import { Hanging, Springs, step, type Cue } from "../cat/springs.ts";
import { asText, placed, turned, type Matrix, type Point } from "../cat/matrix.ts";
import type { PartNow, PartsScene } from "../parts-scene.ts";

/** What of the tortoise can move. Lengths are in the units of its drawing, with its feet on 0 and up below 0. */
export const channels = [
  "x",
  "y",
  "turn",
  "tall",
  "neck",
  "headY",
  "headTurn",
  "eye",
  "tuck",
] as const;

export type Channel = (typeof channels)[number];

export type TortoisePose = Readonly<Record<Channel, number>>;

export type TortoiseCue = Cue<Channel> & {
  /** Sets one foot this far ahead. The body comes after its feet. */
  readonly steps?: Step;
  readonly walks?: boolean;
};

export interface Step {
  readonly foot: Foot;
  readonly by: number;
  /** In ms. */
  readonly takes: number;
}

export type Foot = (typeof feet)[number];

/** Four legs, the far ones behind: back and front. */
export const feet = ["far-back", "far-front", "near-back", "near-front"] as const;

/** It stands on its four feet and looks ahead, to the right. */
export const standing: TortoisePose = {
  x: 0,
  y: -3.5,
  turn: 0,
  tall: 1,
  neck: 1,
  headY: 0,
  headTurn: 0,
  eye: 1,
  tuck: 0,
};

/** Nothing of it is seen but the shell. */
export const insideShell: TortoisePose = { ...standing, y: 5, neck: 0, headY: -3, tuck: 1 };

/**
 * The tortoise. A foot stays on its point of the ground until its next step, and the heavy body is pulled after the
 * feet. It moves the parts of the drawing in `tools/street-art/drawings/floor.js`.
 */
export class TortoiseActor implements PartsScene {
  constructor(start: TortoisePose) {
    this.#springs = new Springs(channels, start);
    this.#ground = { y: start.y, turn: start.turn };
  }

  play(cues: readonly TortoiseCue[]): void {
    this.#time = 0;
    this.#cues = cues.toSorted((one, other) => one.at - other.at);
  }

  advance(ms: number): void {
    this.#left += ms / 1000;
    for (; this.#left >= step; this.#left -= step) this.#advanceStep();
  }

  get isStill(): boolean {
    const isHanging = [this.#tail, this.#nod].some(({ speed }) => Math.abs(speed) >= 0.3);
    return this.#cues.length === 0 && !this.#isWalking && this.#springs.isStill && !isHanging;
  }

  /** Where each part of the drawing stands. */
  parts(): ReadonlyMap<string, PartNow> {
    const at = (name: Channel) => this.#springs.at(name);
    const parts = new Map<string, PartNow>();
    const put = (name: string, matrix: Matrix, isSeen = true) =>
      parts.set(name, { transform: asText(matrix), seen: isSeen ? 1 : 0 });
    const tuck = between(0, at("tuck"), 1);
    const tall = at("tall");
    const wide = 1 / Math.sqrt(tall);
    const middle = { x: at("x") - 2, y: at("y") - 5 };
    const body = turned(middle, at("turn"), wide, tall);
    const on = (x: number, y: number) => pointOn(body, x + 2, y + 5);
    put("shell", [...turnOf(body), ...placeOf(on(0, 0))]);
    for (const [name, foot] of this.#feet) {
      const { home, lift, angle } = foot;
      const under = at("x") + home * 0.55 - 2;
      const sole = { x: foot.x + tuck ** 2 * (under - foot.x), y: -lift - tuck * 9 };
      const hip = on(home - 1, -13);
      const turn = angle * degree;
      const ankle = { x: sole.x + Math.sin(turn) * 6, y: sole.y - 6 * Math.cos(turn) };
      put(`leg-${name}`, [
        Math.max(0.01, 1 - tuck * 1.6),
        0,
        ankle.x - hip.x,
        ankle.y - hip.y,
        hip.x,
        hip.y,
      ]);
      put(`foot-${name}`, turned(sole, angle, 1 - tuck * 0.6, 1 - tuck * 0.6));
    }
    const small = 1 - tuck * 0.95;
    put("tail", turned(on(-24, -8), at("turn") + this.#tail.at, small, small), tuck <= 0.8);
    const nod = turned({ x: 10, y: -10 }, at("headTurn") + this.#nod.at, 1, 1);
    const head = pointOn(nod, -10, 10);
    const neck = on(head.x + (at("neck") - 1) * 29, head.y + at("headY"));
    put("head", [...turnOf(times(body, nod)), ...placeOf(neck)]);
    const eye = between(0, at("eye"), 1.3);
    put("eye", placed({ x: 33, y: -21 }, 1, Math.max(0.05, eye)), eye > 0.25);
    put("lid", placed({ x: 33, y: -21 }), eye <= 0.25);
    const shade = 1 + Math.max(0, -at("y")) * 0.01;
    put("shade", placed({ x: at("x") + 2 - 4 * tuck, y: 0 }, shade, 1));
    return parts;
  }

  #advanceStep(): void {
    this.#time += step * 1000;
    while (this.#cues[0] !== undefined && this.#cues[0].at <= this.#time) this.#take(this.#cues[0]);
    this.#springs.advance();
    this.#walk();
    const speed = (name: Channel) => this.#springs.speed(name);
    this.#tail.follow(-speed("x") * 0.5 - speed("y") * 0.25);
    this.#nod.follow(-speed("y") * 0.16 - speed("turn") * 0.25);
  }

  #take(cue: TortoiseCue): void {
    this.#cues = this.#cues.slice(1);
    const { to, steps, walks } = cue;
    this.#ground = { y: to?.y ?? this.#ground.y, turn: to?.turn ?? this.#ground.turn };
    this.#springs.aim(cue);
    if (walks !== undefined) this.#isWalking = walks;
    const foot = steps && this.#feet.get(steps.foot);
    if (steps === undefined || foot === undefined) return;
    foot.way = {
      from: foot.x,
      to: foot.x + steps.by,
      since: this.#time,
      takes: steps.takes,
    };
  }

  #walk(): void {
    let sag = 0;
    let lean = 0;
    for (const [name, foot] of this.#feet) {
      const { way } = foot;
      if (way === undefined) continue;
      const share = (this.#time - way.since) / way.takes;
      const ahead = name.endsWith("front") ? 1 : -1;
      if (share >= 1) {
        Object.assign(foot, { x: way.to, lift: 0, angle: 0, way: undefined });
        this.#springs.kick({ y: 20, turn: ahead * 9, headY: 16 });
        continue;
      }
      foot.x = way.from + (way.to - way.from) * evenly(between(0, (share - 0.12) / 0.8, 1));
      foot.lift = 6 * Math.sin(Math.PI * between(0, share * 1.02, 1)) ** 0.8;
      foot.angle =
        share < 0.55
          ? 26 * Math.sin((Math.PI * share) / 0.55)
          : -14 * Math.sin((Math.PI * (share - 0.55)) / 0.45);
      const up = Math.sin(Math.PI * share);
      sag += up * 1.1;
      lean += ahead * up * 2.6;
    }
    if (!this.#isWalking) return;
    const all = [...this.#feet.values()];
    const x = all.reduce((sum, foot) => sum + foot.x - foot.home, 0) / all.length;
    this.#springs.aim({ to: { x }, quick: 7.5, swing: 0.95 });
    const { y, turn } = this.#ground;
    this.#springs.aim({ to: { y: y + sag, turn: turn + lean }, quick: 13, swing: 0.55 });
  }

  readonly #springs: Springs<Channel>;
  readonly #tail = new Hanging(13, 0.3);
  readonly #nod = new Hanging(15, 0.42);
  readonly #feet = new Map<Foot, FootNow>(
    feet.map((name) => [
      name,
      { home: homes[name], x: homes[name], lift: 0, angle: 0, way: undefined },
    ]),
  );
  #ground: Pick<TortoisePose, "y" | "turn">;
  #isWalking = false;
  #cues: readonly TortoiseCue[] = [];
  #time = 0;
  #left = 0;
}

interface FootNow {
  readonly home: number;
  x: number;
  lift: number;
  angle: number;
  way: Way | undefined;
}

interface Way {
  readonly from: number;
  readonly to: number;
  readonly since: number;
  readonly takes: number;
}

const homes: Readonly<Record<Foot, number>> = {
  "far-back": -7,
  "far-front": 19,
  "near-back": -13,
  "near-front": 13,
};

const degree = Math.PI / 180;

function pointOn([a, b, c, d, x, y]: Matrix, px: number, py: number): Point {
  return { x: x + px * a + py * c, y: y + px * b + py * d };
}

function turnOf([a, b, c, d]: Matrix): readonly [number, number, number, number] {
  return [a, b, c, d];
}

function placeOf({ x, y }: Point): readonly [number, number] {
  return [x, y];
}

/** First the inner one, and the outer one around it. Where they stand doesn't count. */
function times([a, b, c, d]: Matrix, [e, f, g, h]: Matrix): Matrix {
  return [a * e + c * f, b * e + d * f, a * g + c * h, b * g + d * h, 0, 0];
}

function between(least: number, value: number, most: number): number {
  return Math.max(least, Math.min(most, value));
}

/** `cubic-bezier(0.45, 0, 0.3, 1)`, solved for its time by halving. */
function evenly(share: number): number {
  let [from, to] = [0, 1];
  for (let i = 0; i < 20; i += 1) {
    const time = (from + to) / 2;
    const x = 1.35 * time * (1 - time) ** 2 + 0.9 * time ** 2 * (1 - time) + time ** 3;
    if (x < share) from = time;
    else to = time;
  }
  return 3 * from ** 2 * (1 - from) + from ** 3;
}
