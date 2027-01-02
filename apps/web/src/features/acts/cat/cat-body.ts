import type { Channel } from "./cat-pose.ts";
import { tail } from "./cat-drawing.tsx";
import { placed, turned, type Matrix, type Point } from "./matrix.ts";
import { Hanging, step, type Springs } from "./springs.ts";

/** Where each part of the drawing stands, and how much of a part is seen. */
export interface PartsNow {
  readonly moves: ReadonlyMap<string, Matrix>;
  readonly shows: ReadonlyMap<string, number>;
  /** Where the paws are, for a thing that they touch. */
  readonly paws: Readonly<Record<Side, Point>>;
}

export type Side = "left" | "right";

/**
 * Joins the parts of the cat: the feet stay where they are, the chest turns over the hips, the elbow follows the paw,
 * and ears and tail come late.
 */
export class CatBody {
  constructor(springs: Springs, bending: readonly Side[]) {
    this.#springs = springs;
    this.#elbows = new Map(bending.map((side) => [side, 1]));
  }

  /** The ear twitches once. */
  twitch(): void {
    this.#earRight.speed += 520;
  }

  /** One step of everything that hangs on the cat. */
  advance(): void {
    const speed = (name: Channel) => this.#springs.speed(name);
    const at = (name: Channel) => this.#springs.at(name);
    const aside = softly(
      speed("yaw") * 0.9 + (speed("headX") + speed("rootX")) * 0.07 + speed("tilt") * 0.04,
      9,
    );
    const up = softly(
      (speed("headY") + speed("rootY") + speed("hipY")) * 0.11 + speed("pitch") * 0.7,
      9,
    );
    this.#earLeft.follow(-aside - up - at("ears"));
    this.#earRight.follow(-aside + up + at("ears"));
    const pulled =
      speed("lean") * 0.09 + speed("rootX") * 0.12 + speed("hipX") * 0.2 + speed("yaw") * 0.8;
    let goal = at("tail") - softly(pulled, 26);
    for (const piece of this.#tail) goal = piece.follow(goal);
    for (const [side, bend] of this.#elbows) {
      this.#elbows.set(side, bend + (this.#wantedBend(side) - bend) * step * 22);
    }
  }

  get isStill(): boolean {
    return [this.#earLeft, this.#earRight, ...this.#tail].every(
      ({ speed }) => Math.abs(speed) < 0.3,
    );
  }

  /** Ears, tail and elbow hang at once as they do when the cat has stood like this for long. */
  rest(): void {
    const ears = this.#springs.at("ears");
    for (const [part, at] of [
      [this.#earLeft, -ears],
      [this.#earRight, ears],
      ...this.#tail.map((piece) => [piece, this.#springs.at("tail")] as const),
    ] as const) {
      part.at = at;
      part.speed = 0;
    }
    for (const side of this.#elbows.keys()) this.#elbows.set(side, this.#wantedBend(side));
  }

  parts(): PartsNow {
    const at = (name: Channel) => this.#springs.at(name);
    const moves = new Map<string, Matrix>();
    const [x, y, hipX] = [at("rootX"), at("rootY"), at("hipX")];
    const lie = this.#lie();
    const hips = this.#hips();
    for (const [side, footX] of [
      ["left", -7.5],
      ["right", 7.5],
    ] as const) {
      const tall = between(0.25, (11 - hips.y + y) / 11, 1.5);
      moves.set(`foot-${side}`, [1, 0, 0, 1, x + footX, y - 2.5]);
      moves.set(`leg-${side}`, [1, 0, (-hipX * 0.8) / 9, tall, x + footX * 0.8, y - 4]);
    }
    const chest = this.#chest();
    moves.set("hips", [chest.wide, 0, 0, chest.tall, hips.x, hips.y]);
    moves.set("chest", chest.matrix);
    const belly = between(0, 1 - lie * 1.6, 1);
    moves.set(
      "belly",
      placed(chest.point(at("yaw") * 1.6, -4), chest.wide * belly, chest.tall * belly),
    );
    const loaf = { x: hips.x - 2 * (1 - lie), y };
    moves.set("loaf", placed(loaf, mix(0.2, 1, lie), mix(0.5, 1, lie) * mix(1, at("squash"), lie)));
    const neck = chest.point(0, -18);
    const head = {
      x: neck.x + at("headX") - lie * 7,
      y: neck.y - mix(12, 3, lie) + at("headY") + lie * 4.2,
    };
    const tilt = (at("tilt") + this.#lean() * 0.3) * (1 - lie * 0.7);
    moves.set("head", turned(head, tilt, 0.86, 0.86));
    const shows = new Map([...this.#turnFace(moves), ["loaf", lie > 0.05 ? 1 : 0]]);
    const paws = { left: this.#arm(moves, "left"), right: this.#arm(moves, "right") };
    this.#tailFrom(moves, {
      x: hips.x + mix(-9, 41, lie),
      y: hips.y - lie * 9 + mix(-12, -5, lie),
    });
    return { moves, shows, paws };
  }

  /** What is nearer to you moves farther, and that makes it a turn of the head. */
  #turnFace(moves: Map<string, Matrix>): ReadonlyMap<string, number> {
    const yaw = between(-1, this.#springs.at("yaw"), 1);
    const pitch = this.#springs.at("pitch");
    const wide = this.#springs.at("wide");
    const [toLeft, toRight, aside] = [Math.max(0, -yaw), Math.max(0, yaw), Math.abs(yaw)];
    const part = (name: string, turn: FaceTurn) => moves.set(name, faceTurned(turn));
    const ear = { y: -12, tall: 1 + pitch * 0.1, right: 2.2 * yaw, down: pitch * 2.2 };
    part("ear-left", {
      ...ear,
      x: -12,
      wide: 1 - 0.18 * toLeft + 0.04 * toRight,
      angle: this.#earLeft.at,
    });
    part("ear-right", {
      ...ear,
      x: 12,
      wide: 1 - 0.18 * toRight + 0.04 * toLeft,
      angle: this.#earRight.at,
    });
    const eye = { y: -2, tall: wide, right: 4.6 * yaw, down: pitch * 4 };
    part("eye-left", { ...eye, x: -8.5, wide: (1 - 0.12 * toLeft) * wide });
    part("eye-right", { ...eye, x: 8.5, wide: (1 - 0.12 * toRight) * wide });
    part("asleep", { right: 4.6 * yaw, down: pitch * 4 });
    part("stripes", { y: -12, wide: 1 - 0.1 * aside, right: 3.6 * yaw, down: pitch * 3 });
    part("muzzle", { y: 6.5, wide: 1 - 0.06 * aside, right: 5.6 * yaw, down: pitch * 3.6 });
    part("nose", { right: 6.6 * yaw, down: pitch * 4.6 });
    return new Map([
      ["cheek-left", toRight],
      ["cheek-right", toLeft],
    ]);
  }

  #lie(): number {
    return between(0, this.#springs.at("lie"), 1.06);
  }

  #lean(): number {
    return this.#springs.at("lean") - this.#lie() * 34;
  }

  #hips(): Point {
    const at = (name: Channel) => this.#springs.at(name);
    const lie = this.#lie();
    return { x: at("rootX") + at("hipX") + lie * 3, y: at("rootY") + at("hipY") + lie * 9 };
  }

  /** The chest stands on the hips and turns there. */
  #chest() {
    const tall = this.#springs.at("squash");
    const wide = 1 / Math.sqrt(tall);
    const hips = this.#hips();
    const foot = { x: hips.x, y: hips.y - 16 * tall };
    const matrix = turned(foot, this.#lean(), wide, tall);
    const [a, b, c, d] = matrix;
    return {
      wide,
      tall,
      matrix,
      point: (x: number, y: number): Point => ({
        x: foot.x + x * a + y * c,
        y: foot.y + x * b + y * d,
      }),
    };
  }

  #reach(side: Side) {
    const at = (name: Channel) => this.#springs.at(name);
    const shoulderX = side === "left" ? -10 : 10;
    const lie = Math.min(1, this.#lie());
    const shoulder = this.#chest().point(
      mix(shoulderX, shoulderX * 0.3 - 6, lie),
      mix(-13.5, -9, lie),
    );
    const free = 1 - at(`${side}Pin`);
    const asked = {
      x: at(`${side}X`) + (shoulder.x - shoulderX) * free,
      y: at(`${side}Y`) + (shoulder.y + 29.5) * free,
    };
    const far = Math.max(0.01, Math.hypot(asked.x - shoulder.x, asked.y - shoulder.y));
    const ahead = { x: (asked.x - shoulder.x) / far, y: (asked.y - shoulder.y) / far };
    const length = Math.min(far, longestArm);
    const paw = { x: shoulder.x + ahead.x * length, y: shoulder.y + ahead.y * length };
    return { shoulder, ahead, length, paw };
  }

  /** An elbow hangs under an arm that is down, and over one that is raised. */
  #wantedBend(side: Side): number {
    return between(-1, (this.#reach(side).ahead.y - 0.3) * 2.6, 1);
  }

  #arm(moves: Map<string, Matrix>, side: Side): Point {
    const { shoulder, ahead, length, paw } = this.#reach(side);
    const stretch = Math.max(1, length / 16.6);
    const [upper, lower] = [9 * stretch, 8 * stretch];
    const cos = between(-1, (upper ** 2 + length ** 2 - lower ** 2) / (2 * upper * length), 1);
    const along = upper * cos;
    const bend = (this.#elbows.get(side) ?? 1) * (side === "right" ? -1 : 1);
    const out = upper * Math.sqrt(1 - cos ** 2) * bend;
    const elbow = {
      x: shoulder.x + ahead.x * along - ahead.y * out,
      y: shoulder.y + ahead.y * along + ahead.x * out,
    };
    moves.set(`upper-arm-${side}`, fromTo(shoulder, elbow, 9));
    moves.set(`lower-arm-${side}`, fromTo(elbow, paw, 8));
    moves.set(`paw-${side}`, turned(paw, angleOf(elbow, paw), 1, 1));
    return paw;
  }

  #tailFrom(moves: Map<string, Matrix>, from: Point): void {
    const puff = this.#springs.at("puff");
    const long = 1 + (puff - 1) * 0.3;
    const curl = this.#springs.at("curl");
    const lie = this.#lie();
    let { x, y } = from;
    this.#tail.forEach((piece, at) => {
      const angle =
        mix(tailCurve[at] ?? 0, tailLying[at] ?? 0, lie) +
        piece.at * (0.45 + at * 0.1) +
        curl * at * 0.32;
      moves.set(tail[at] ?? "", turned({ x, y }, angle, puff, long));
      const turn = angle * degree;
      x += Math.sin(turn) * pieceOfTail * long;
      y -= Math.cos(turn) * pieceOfTail * long;
    });
  }

  readonly #springs: Springs;
  /** How far each elbow that can bend to both sides hangs, from -1 to 1. */
  readonly #elbows: Map<Side, number>;
  readonly #earLeft = new Hanging(30, 0.36);
  readonly #earRight = new Hanging(26, 0.36);
  readonly #tail = tail.map((_, at) => new Hanging(17 - at * 0.6, 0.6));
}

interface FaceTurn {
  readonly x?: number;
  readonly y?: number;
  readonly wide?: number;
  readonly tall?: number;
  readonly right: number;
  readonly down: number;
  readonly angle?: number;
}

function faceTurned({
  x = 0,
  y = 0,
  wide = 1,
  tall = 1,
  right,
  down,
  angle = 0,
}: FaceTurn): Matrix {
  const [a, b, c, d] = turned({ x: 0, y: 0 }, angle, wide, tall);
  return [a, b, c, d, x + right - x * a - y * c, y + down - x * b - y * d];
}

/** A line of this length that is drawn downwards, laid from one point to another. */
function fromTo(from: Point, to: Point, drawn: number): Matrix {
  const long = Math.hypot(to.x - from.x, to.y - from.y);
  return turned(from, angleOf(from, to), 1, Math.max(0.3, long / drawn));
}

function angleOf(from: Point, to: Point): number {
  return Math.atan2(to.y - from.y, to.x - from.x) / degree - 90;
}

/** As it is, but never beyond this on either side. */
function softly(value: number, most: number): number {
  return most * Math.tanh(value / most);
}

function mix(from: number, to: number, share: number): number {
  return from + (to - from) * share;
}

function between(least: number, value: number, most: number): number {
  return Math.max(least, Math.min(most, value));
}

const degree = Math.PI / 180;
const longestArm = 25.5;
const pieceOfTail = 3.9;
const tailCurve = [-104, -94, -78, -56, -32, -12, 4, 18] as const;
const tailLying = [96, 90, 80, 66, 48, 28, 8, -10] as const;
