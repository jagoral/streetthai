import { armsDown, calm } from "../acts/cat/cat-pose.ts";
import { step, type Cue } from "../acts/cat/springs.ts";
import { FallingPile } from "../acts/falling-pile.ts";
import { places } from "../acts/pile-places.ts";
import { place, type ActOnShelf } from "./shelf-stage.ts";

/** One more thing falls onto the pile, a leg of the table breaks, and everything rolls off. */
export class TooMuch implements ActOnShelf {
  constructor() {
    this.#pile.put(pileSize - 1);
  }

  cues(): readonly Cue[] {
    return [
      {
        at: 0,
        to: { ...calm, ...armsDown, yaw: 0.8, pitch: -1, tilt: 6, ears: -4, lean: -3 },
        quick: 30,
        swing: 0.7,
        look: { eyes: "open" },
      },
      { at: 250, to: { pitch: -0.1, tilt: 2 }, quick: 34, swing: 0.8 },
      {
        at: 400,
        to: {
          lean: 9,
          hipX: 1.5,
          pitch: 0.05,
          yaw: 0.95,
          wide: 1.18,
          squash: 0.97,
          headX: 2,
          tail: -14,
        },
        quick: 30,
        swing: 0.7,
      },
      {
        at: 785,
        to: {
          lean: -17,
          hipX: -2,
          headX: -4,
          headY: -3,
          squash: 1.1,
          wide: 1.32,
          tilt: -6,
          yaw: 0.7,
          pitch: 0,
          ears: -9,
          puff: 1.5,
          curl: -10,
        },
        quick: 36,
        swing: 0.45,
        kick: { rootY: -150 },
      },
      { at: 800, to: pawsOnCheeks, quick: 32, swing: 0.7 },
      {
        at: 1120,
        to: {
          lean: -5,
          squash: 1,
          pitch: 0.55,
          yaw: 0.95,
          tilt: 5,
          headX: 0,
          headY: 1,
          wide: 1.2,
          puff: 1.2,
          curl: 0,
          tail: 0,
        },
        quick: 15,
        swing: 0.7,
      },
    ];
  }

  begin(): void {
    this.#time = 0;
    this.#pile.grow(pileSize);
  }

  end(): void {
    this.#time = longAgo;
    this.#pile.put(pileSize);
    this.#top = { angle: lowest, speed: 0 };
    this.#leg = { angle: flat, speed: 0 };
  }

  advance(): void {
    if (this.#time === undefined) return;
    this.#time += step;
    this.#top.speed += 42 * this.#pile.advance();
    if (this.#time < breaksAfter) this.#shake();
    else this.#fall();
  }

  get isStill(): boolean {
    return this.#time === undefined || this.#time > allLiesAfter;
  }

  drawInto(drawing: SVGSVGElement): void {
    place(drawing, "top", `rotate(${this.#top.angle.toFixed(2)} 102 66) translate(92 62)`);
    place(drawing, "leg", `translate(211 100) rotate(${this.#leg.angle.toFixed(2)})`);
    for (const { number, order } of rolling) {
      const thing = drawing.querySelector(`[data-stands="pile-${number}"]`);
      const { seen, pressed } = this.#pile.at(number);
      const { x, y, turned } = this.#whereIs(number, order);
      const shape = `scale(${(1 + pressed * 0.5).toFixed(3)} ${(1 - pressed).toFixed(3)})`;
      thing?.setAttribute("opacity", String(seen));
      thing?.setAttribute(
        "transform",
        `translate(${x.toFixed(2)} ${y.toFixed(2)}) ${shape} rotate(${turned.toFixed(1)} 0 -7.2) scale(.5)`,
      );
    }
  }

  #shake(): void {
    const top = this.#top;
    top.speed += (-top.angle * 420 - top.speed * 7) * step;
    top.angle += top.speed * step;
  }

  /** The top falls, and pushes the broken leg down before it. */
  #fall(): void {
    const [top, leg] = [this.#top, this.#leg];
    fallTo(top, { end: lowest, pull: 900, hops: 0.28, calmBelow: 12 });
    fallTo(leg, { end: flat, pull: 500 + leg.angle * 22, hops: 0.22, calmBelow: 25 });
    const room = 33 - 109 * Math.tan(Math.max(0, top.angle) * degree);
    const least = Math.acos(between(0, room / 33, 1)) / degree;
    if (leg.angle >= least) return;
    leg.angle = least;
    leg.speed = Math.max(leg.speed, 260);
  }

  /** On the pile, on its way down the top and over the end of it, or on the floor. */
  #whereIs(number: number, order: number) {
    const [besides, up] = places[number] ?? [0, 0];
    const from = pileAt + besides;
    const above = -up * 1.1 - this.#pile.at(number).height;
    const angle = ((number * 47) % 50) - 25;
    const since = (this.#time ?? 0) - breaksAfter - 0.03 - order * 0.016;
    if (since <= 0) return { x: from, y: this.#topAt(from) + above, turned: angle };
    const long = 0.46 + (number % 4) * 0.05;
    const share = Math.min(1, since / long);
    const end = onFloor(order);
    const x = from + (end.x - from) * rolled(share);
    const overEnd = between(0, (x - topEnds) / 12, 1);
    const ground = this.#topAt(Math.min(x, topEnds)) * (1 - overEnd) + end.y * overEnd;
    const sunk = Math.min(1, share * 1.5);
    const hop = Math.sin(between(0, (since - long * 0.55) / 0.2, 1) * Math.PI);
    const y =
      ground + above * (1 - sunk * sunk * (3 - 2 * sunk)) - hop * (number % 2 === 1 ? 4 : 2);
    const arrived = Math.max(0, share * 4 - 3);
    return { x, y: y + (end.y - y) * arrived, turned: angle + (x - from) * 4.6 };
  }

  #topAt(x: number): number {
    return 62 + (x - 102) * Math.tan(this.#top.angle * degree);
  }

  /** In seconds since the act began. */
  #time: number | undefined;
  #top: Falling = { angle: 0, speed: 0 };
  #leg: Falling = { angle: 0, speed: 0 };
  readonly #pile = new FallingPile();
}

const pileSize = 15;

/** The things of the pile, and as which one each of them rolls off: what lies nearest to the falling end goes first. */
const rolling = places
  .slice(0, pileSize)
  .map(([x, y], number) => ({ number, far: x + y * 0.5 }))
  .toSorted((one, other) => other.far - one.far)
  .map(({ number }, order) => ({ number, order }));

/** The numbers of the things in the order in which to draw them: on the floor the lower ones lie in front. */
export const thingsOfPile: readonly number[] = rolling
  .toSorted((one, other) => onFloor(one.order).y - onFloor(other.order).y)
  .map(({ number }) => number);

interface Falling {
  angle: number;
  speed: number;
}

interface FallTo {
  /** In degrees. There it lies, after it has hopped a little. */
  readonly end: number;
  readonly pull: number;
  readonly hops: number;
  readonly calmBelow: number;
}

function fallTo(one: Falling, { end, pull, hops, calmBelow }: FallTo): void {
  one.speed += pull * step;
  one.angle += one.speed * step;
  if (one.angle < end) return;
  one.angle = end;
  one.speed = one.speed * hops < calmBelow ? 0 : -one.speed * hops;
}

/** Three rows beside the end of the top, filled in a mixed order. */
function onFloor(order: number) {
  const slot = (order * 7) % pileSize;
  const row = Math.floor(slot / 5);
  return { x: 292 - (slot % 5) * 14.5 - (row % 2) * 7, y: 95 + row * 5.5 };
}

/** It begins slowly, and the floor brakes it. */
function rolled(share: number): number {
  if (share < 0.35) return (share * share * 0.9) / 0.35;
  return 0.315 + 0.685 * (1 - (1 - (share - 0.35) / 0.65) ** 2.2);
}

function between(least: number, value: number, most: number): number {
  return Math.max(least, Math.min(most, value));
}

const pawsOnCheeks = {
  rightX: 14.5,
  rightY: -36,
  rightPin: 0,
  leftX: -14.5,
  leftY: -36,
  leftPin: 0,
} as const;
const degree = Math.PI / 180;
const pileAt = 166;
const topEnds = 222;
const breaksAfter = 0.78;
const allLiesAfter = 2.6;
const longAgo = 9;
const lowest = 13;
const flat = 84;
