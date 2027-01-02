import { limbs, mix, turned, type Foot, type Point } from "./gecko-shapes.ts";

/** Where his neck is on the wall, where he looks in degrees, and how large he is. */
export interface Standing {
  readonly x: number;
  readonly y: number;
  readonly angle: number;
  readonly size: number;
}

export interface FootNow {
  /** In his own units, as his drawing has them. */
  readonly at: Point;
  /** 0 on the wall, 1 at its highest. */
  readonly lift: number;
}

export interface GeckoPose {
  readonly standing: Standing;
  readonly feet: Readonly<Record<Foot, FootNow>>;
  /** The bow of his back, from -1 to 1. */
  readonly bend: number;
  /** How far the tail has followed it. */
  readonly sway: number;
  /** In degrees. */
  readonly nod: number;
  readonly look: Point;
  /** 1 open, near 0 shut. */
  readonly lid: number;
}

/**
 * The gecko on his wall. A foot stands on one point of the wall until its next step, and the body moves over it. Nothing
 * moves by itself: `pass` lets his time go on, so a test and a page count by the same clock.
 */
export class GeckoWalk {
  constructor(standing: Standing) {
    this.#body = standing;
    this.#feet = feetOf(standing);
  }

  get pose(): GeckoPose {
    const inOwnUnits = ({ at: [x, y], lift }: FootNow): FootNow => {
      const { x: neckX, y: neckY, angle, size } = this.#body;
      const [a, b] = turned([x - neckX, y - neckY], -angle);
      return { at: [a / size, b / size], lift };
    };
    return {
      standing: this.#body,
      feet: forEachFoot((foot) => inOwnUnits(this.#feet[foot])),
      bend: this.#bend,
      sway: this.#sway,
      nod: this.#nod,
      look: this.#look,
      lid: this.#lid(),
    };
  }

  get isWalking(): boolean {
    return this.#beat !== undefined;
  }

  /** Somebody speaks, and he stands still with the foot in the air. */
  get isCaught(): boolean {
    return this.#isCaught && this.isWalking;
  }

  /** False as soon as the next frame would show the same picture. */
  get isMoving(): boolean {
    const isBlinking = this.#time - this.#blinkedAt <= blinkTime;
    const isLooking =
      Math.abs(this.#nodTo - this.#nod) > 0.02 ||
      Math.hypot(this.#lookTo[0] - this.#look[0], this.#lookTo[1] - this.#look[1]) > 0.02;
    const isSwinging =
      Math.abs(this.#bend * tailReach - this.#sway) > 0.004 || Math.abs(this.#swing) > 0.00002;
    return isBlinking || isLooking || (this.#speed > 0 && (this.isWalking || isSwinging));
  }

  /** Walks straight on to a point before him, and stands there as he is drawn. */
  walkTo({ x, y }: Pick<Standing, "x" | "y">): void {
    const { size } = this.#body;
    const way = Math.hypot(x - this.#body.x, y - this.#body.y) / size;
    if (this.isWalking || way < 1) return;
    let steps = this.#pair === 1 ? 3 : 2;
    while (way / (steps - 1) > longestStride) steps += 2;
    this.#stride = way / (steps - 1);
    this.#left = steps;
    this.#goal = { ...this.#body, x, y };
    this.#isFirst = true;
    this.#step();
  }

  /** He brakes within a few frames. Where no foot is up yet, the one that is about to go up does so first. */
  catch(): void {
    this.#isCaught = true;
    this.#caughtAt = this.#time;
  }

  /** He puts down the foot that is in the air, and stays like that. */
  release(): void {
    this.#isCaught = false;
    this.#left = 0;
    if (this.#beat !== undefined) this.#beat = { ...this.#beat, ms: Math.max(this.#beat.ms, 300) };
  }

  lookAt(look: Point, nod: number): void {
    this.#lookTo = look;
    this.#nodTo = nod;
  }

  blink(): void {
    this.#blinkedAt = this.#time;
  }

  pass(ms: number): void {
    const parts = Math.max(1, Math.ceil(ms / finestStep));
    for (let n = 0; n < parts; n++) this.#pass(ms / parts);
  }

  #pass(ms: number): void {
    this.#time += ms;
    this.#brake(ms);
    const own = ms * this.#speed;
    if (this.#beat !== undefined) this.#goOn(this.#beat, own);
    this.#swing += ((this.#bend * tailReach - this.#sway) * 0.00021 - this.#swing * 0.017) * own;
    this.#sway += this.#swing * own;
    this.#look = [
      near(this.#look[0], this.#lookTo[0], ms / 38),
      near(this.#look[1], this.#lookTo[1], ms / 38),
    ];
    this.#nod = near(this.#nod, this.#nodTo, ms / 90);
  }

  #brake(ms: number): void {
    const highest = Math.max(...footNames.map((foot) => this.#feet[foot].lift));
    const isStill =
      this.#isCaught &&
      (this.#beat === undefined || highest > 0.55 || this.#time - this.#caughtAt > 90);
    const goal = isStill ? 0 : 1;
    this.#speed = near(this.#speed, goal, ms / (goal < this.#speed ? 28 : 110));
    if (isStill && this.#speed < 0.02) this.#speed = 0;
  }

  #goOn(beat: Beat, own: number): void {
    const done = Math.min(1, beat.done + own / beat.ms);
    this.#beat = { ...beat, done };
    const moved = paceOf(beat, done);
    const { from, to } = beat;
    this.#body = { ...to, x: mix(from.x, to.x, moved), y: mix(from.y, to.y, moved) };
    const swung = Math.min(1, Math.max(0, (done - 0.04) / 0.78));
    const over = smooth(swung);
    for (const { foot, start, end } of beat.feet) {
      this.#feet[foot] = {
        at: [mix(start[0], end[0], over), mix(start[1], end[1], over)],
        lift: swung > 0 && swung < 1 ? Math.sin(Math.PI * swung) ** 0.8 : 0,
      };
    }
    const side = beat.isLast ? 0 : this.#pair === 0 ? 1 : -1;
    this.#bend = mix(beat.bend, side, smooth(done));
    if (done === 1) this.#step();
  }

  #step(): void {
    if (this.#left === 0) {
      this.#beat = undefined;
      return;
    }
    this.#pair = this.#pair === 0 ? 1 : 0;
    this.#left -= 1;
    const isLast = this.#left === 0;
    const from = this.#body;
    const way = (this.#isFirst || isLast ? this.#stride / 2 : this.#stride) * from.size;
    const [x, y] = turned([way, 0], from.angle);
    const to = isLast ? this.#goal : { ...from, x: from.x + x, y: from.y + y };
    const ahead = isLast ? 0 : this.#stride / 2;
    this.#beat = {
      from,
      to,
      feet: pairs[this.#pair].map((foot) => {
        const [footX, footY] = isLast ? restOf(foot) : middleOfStep[foot];
        return { foot, start: this.#feet[foot].at, end: onWall([footX + ahead, footY], to) };
      }),
      ms: beatTime * (this.#isFirst ? 1.25 : isLast ? 1.5 : 1),
      done: 0,
      isFirst: this.#isFirst,
      isLast,
      bend: this.#bend,
    };
    this.#isFirst = false;
  }

  #lid(): number {
    const since = this.#time - this.#blinkedAt;
    if (since > blinkTime) return 1;
    if (since < 70) return mix(1, 0.06, since / 70);
    return since < 105 ? 0.06 : mix(0.06, 1, smooth((since - 105) / (blinkTime - 105)));
  }

  #body: Standing;
  #feet: Record<Foot, FootNow>;
  #beat: Beat | undefined;
  #goal: Standing = nowhere;
  #stride = 0;
  #left = 0;
  #pair: 0 | 1 = 1;
  #isFirst = false;
  #bend = 0;
  #sway = 0;
  #swing = 0;
  #speed = 1;
  #isCaught = false;
  #caughtAt = 0;
  #time = 0;
  #blinkedAt = Number.NEGATIVE_INFINITY;
  #look: Point = [0, 0];
  #lookTo: Point = [0, 0];
  #nod = 0;
  #nodTo = 0;
}

/** From the start of a blink until the eye is open again, in ms. */
export const blinkTime = 230;

interface Beat {
  readonly from: Standing;
  readonly to: Standing;
  readonly feet: readonly FootOnItsWay[];
  readonly ms: number;
  readonly done: number;
  readonly isFirst: boolean;
  readonly isLast: boolean;
  readonly bend: number;
}

interface FootOnItsWay {
  readonly foot: Foot;
  readonly start: Point;
  readonly end: Point;
}

const nowhere: Standing = { x: 0, y: 0, angle: 0, size: 1 };
const beatTime = 150;
const longestStride = 46;
const finestStep = 4.2;
const tailReach = 1.15;
const footNames = ["armNear", "armFar", "legNear", "legFar"] as const satisfies readonly Foot[];
const pairs = [
  ["armNear", "legFar"],
  ["armFar", "legNear"],
] as const satisfies readonly (readonly Foot[])[];
const middleOfStep: Readonly<Record<Foot, Point>> = {
  armNear: [-16, 54],
  armFar: [-38, -54],
  legNear: [-115, 61],
  legFar: [-145, -43],
};

function restOf(foot: Foot): Point {
  const [, , [x, y]] = limbs[foot].bones;
  return [x, y];
}

function feetOf(standing: Standing): Record<Foot, FootNow> {
  return forEachFoot((foot) => ({ at: onWall(restOf(foot), standing), lift: 0 }));
}

function forEachFoot(make: (foot: Foot) => FootNow): Record<Foot, FootNow> {
  return {
    armNear: make("armNear"),
    armFar: make("armFar"),
    legNear: make("legNear"),
    legFar: make("legFar"),
  };
}

function onWall([x, y]: Point, { x: neckX, y: neckY, angle, size }: Standing): Point {
  const [a, b] = turned([x * size, y * size], angle);
  return [neckX + a, neckY + b];
}

function paceOf({ isFirst, isLast }: Beat, k: number): number {
  if (isFirst) return k * k * (1.6 - 0.6 * k);
  if (isLast) return 1 - (1 - k) ** 2 * (1 - 0.1 * k);
  return k - Math.sin(2 * Math.PI * k) * 0.055;
}

function near(from: number, to: number, times: number): number {
  return from + (to - from) * (1 - Math.exp(-times));
}

function smooth(k: number): number {
  return k * k * (3 - 2 * k);
}
