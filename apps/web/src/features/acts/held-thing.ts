import type { CatActor } from "./cat/cat-actor.ts";
import { asText, turned, type Point } from "./cat/matrix.ts";
import { step } from "./cat/springs.ts";

/**
 * The thing on the table. A paw pushes it or carries it, or it slides to its place by itself, and it always comes to
 * rest at the same ones.
 */
export class HeldThing {
  constructor(cat: CatActor) {
    this.#cat = cat;
  }

  get isHeld(): boolean {
    return this.#holds !== undefined;
  }

  /** A paw has it, and it is not in both arms yet. */
  get isGripped(): boolean {
    return this.#grip !== undefined;
  }

  /** It lies in front of the cat, or slides there. */
  get isOffered(): boolean {
    return !this.isHeld && !this.isGripped && this.restsAt === places.offered;
  }

  /** Where it lies, or will lie when it slides no more. Ask only while nothing has it. */
  get restsAt(): number {
    return this.#speed === 0 ? this.#x : this.#goal;
  }

  /** From now on the right paw pushes it as soon as they touch. */
  letPush(): void {
    this.#canBePushed = true;
    this.#goal = places.sentBack;
  }

  /** The right paw has it. */
  grab(): void {
    const { right } = this.#cat.parts().paws;
    this.#canBePushed = false;
    this.#grip = { x: this.#x - right.x, y: this.#y - right.y };
  }

  /** It goes into both arms in this time, in seconds, and stays there. */
  hold(time = 0.16): void {
    this.#canBePushed = false;
    this.#grip = undefined;
    this.#holds ??= { from: { x: this.#x, y: this.#y }, share: 0, time };
    this.#holds.time = time;
  }

  /** Slides there on the table, and arrives after about this time in seconds. */
  slideTo(place: keyof typeof places, time: number): void {
    this.#letGo();
    this.#goal = places[place];
    this.#speed = (2 * (this.#goal - this.#x)) / time;
  }

  /** Lies there at once. */
  put(place: keyof typeof places | "held"): void {
    this.#letGo();
    this.#speed = 0;
    this.#spin = 0;
    this.#y = 0;
    if (place === "held") {
      this.hold(0);
      this.advance();
      this.#angle = 4 + this.#cat.at("lean") * 0.5;
      this.#spin = 0;
    } else {
      this.#x = places[place];
      this.#angle = 0;
    }
  }

  advance(): void {
    if (this.#grip !== undefined) this.#followPaw(this.#grip);
    else if (this.#holds !== undefined) this.#lieInArms(this.#holds);
    else this.#lieOnTable();
    this.#angle += this.#spin * step;
  }

  get isStill(): boolean {
    const isCalm = Math.abs(this.#spin) < 0.4 && this.#y === 0;
    if (this.#holds !== undefined) return this.#holds.share === 1 && Math.abs(this.#spin) < 0.4;
    return this.#grip === undefined && this.#speed === 0 && !this.#canBePushed && isCalm;
  }

  asText(): string {
    const pressed = this.#holds === undefined ? 0 : (1 - this.#cat.at("squash")) * 1.1;
    const [wide, tall] = [size * (1 - pressed), size * (1 + pressed)];
    return asText(turned({ x: this.#x, y: this.#y }, this.#angle, wide, tall));
  }

  #followPaw(grip: Point): void {
    const { right } = this.#cat.parts().paws;
    const x = right.x + grip.x;
    this.#speed = (x - this.#x) / step;
    this.#x = x;
    this.#y = Math.min(0, right.y + grip.y);
    this.#spin += (-this.#speed * 0.9 - this.#angle * 300 - this.#spin * 22) * step;
  }

  #lieInArms(holds: Holds): void {
    holds.share = holds.time === 0 ? 1 : Math.min(1, holds.share + step / holds.time);
    const share = holds.share * (2 - holds.share);
    const cat = (name: "rootX" | "rootY" | "hipX" | "hipY" | "lean") => this.#cat.at(name);
    const arms = {
      x: cat("rootX") + cat("hipX") + 1 + cat("lean") * 0.12,
      y: cat("rootY") + cat("hipY") - 1,
    };
    this.#x = holds.from.x + (arms.x - holds.from.x) * share;
    this.#y = holds.from.y + (arms.y - holds.from.y) * share - Math.sin(share * Math.PI) * 2;
    this.#speed = 0;
    this.#spin += ((cat("lean") * 0.5 + 4 - this.#angle) * 260 - this.#spin * 22) * step;
  }

  #lieOnTable(): void {
    let push = 0;
    const { right } = this.#cat.parts().paws;
    const edge = this.#x - halfWidth;
    const tip = right.x + halfPaw;
    const isAtItsHeight = right.y > -28 && right.y < 1;
    if (this.#canBePushed && isAtItsHeight && tip > edge && right.x < this.#x) {
      const pushed = Math.max(0, (tip - edge) / step);
      push = Math.min(4000, ((pushed - this.#speed) / step) * 0.06);
      this.#speed = Math.max(Math.min(pushed, 210), this.#speed - 190 * step);
      this.#x = Math.max(tip + halfWidth, this.#x + this.#speed * step);
      this.#hasBeenPushed = true;
    } else if (this.#speed !== 0) {
      push = this.#slide();
    }
    if (this.#hasBeenPushed && this.#speed === 0) this.#canBePushed = false;
    this.#y = Math.abs(this.#y) < 0.02 ? 0 : this.#y * (1 - step * 30);
    this.#spin += (-push * 0.42 - this.#angle * 420 - this.#spin * 13) * step;
  }

  /** The nearer its end, the slower. Gives back how hard the table brakes it. */
  #slide(): number {
    const left = this.#goal - this.#x;
    if (Math.abs(left) < 0.15 || Math.abs(this.#speed) < 3 || left * this.#speed < 0) {
      this.#x = this.#goal;
      this.#speed = 0;
      return 0;
    }
    const brakes = this.#speed ** 2 / (2 * left);
    this.#speed -= brakes * step;
    this.#x += this.#speed * step;
    return -brakes;
  }

  #letGo(): void {
    this.#grip = undefined;
    this.#holds = undefined;
    this.#canBePushed = false;
    this.#hasBeenPushed = false;
  }

  readonly #cat: CatActor;
  #x: number = places.offered;
  #y = 0;
  #speed = 0;
  #angle = 0;
  #spin = 0;
  #goal: number = places.offered;
  #canBePushed = false;
  #hasBeenPushed = false;
  #grip: Point | undefined;
  #holds: Holds | undefined;
}

interface Holds {
  readonly from: Point;
  share: number;
  time: number;
}

/** From the middle of the cat to the middle of the thing. */
export const places = { offered: 43, sentBack: 76 } as const;

const size = 0.95;
const halfWidth = 12.2;
const halfPaw = 3.4;
