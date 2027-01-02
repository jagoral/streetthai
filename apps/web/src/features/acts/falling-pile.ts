import { step } from "./cat/springs.ts";

/** Things that fall onto a pile, one after another. */
export class FallingPile {
  /** From now on so many lie there. The new ones fall, and those that fall already go on. */
  grow(size: number): void {
    const first = this.#falls.length;
    for (let place = first; place < size; place += 1) {
      this.#falls.push({ age: -0.1 - (place - first) * 0.055, height: 190 });
    }
  }

  /** So many lie there at once. */
  put(size: number): void {
    this.#falls = Array.from({ length: size }, () => ({ age: 9, height: 190 }));
  }

  clear(): void {
    this.#falls = [];
  }

  /** All of them land within a blink. */
  hurry(): void {
    for (const fall of this.#falls) {
      if (fall.age >= fallsFor) continue;
      fall.height = heightAt(fall);
      fall.age = fallsFor - 0.1;
      fall.height /= 1 - ((fallsFor - 0.1) / fallsFor) ** 2;
    }
  }

  /** One step of time. Says how many have landed in it. */
  advance(): number {
    let landed = 0;
    for (const fall of this.#falls) {
      const isInAir = fall.age < fallsFor;
      fall.age += step;
      if (isInAir && fall.age >= fallsFor) landed += 1;
    }
    return landed;
  }

  get isStill(): boolean {
    return this.#falls.every(({ age }) => age > fallsFor + 0.5);
  }

  /** How high the thing at this place still is, how much it is pressed together, and how much of it is in sight. */
  at(place: number): PileThing {
    const fall = this.#falls[place];
    if (fall === undefined || fall.age < 0) return { height: 0, pressed: 0, seen: 0 };
    if (fall.age < fallsFor) {
      const seen = Math.min(1, fall.age / comesIntoSightFor);
      return { height: heightAt(fall), pressed: -0.06, seen };
    }
    const since = fall.age - fallsFor;
    const share = Math.min(1, since / hopsFor);
    return {
      height: 22 * share * (1 - share),
      pressed: 0.2 * Math.exp(-since * 16) * Math.cos(since * 34),
      seen: 1,
    };
  }

  #falls: Fall[] = [];
}

export interface PileThing {
  readonly height: number;
  readonly pressed: number;
  readonly seen: number;
}

/** `age` is the time in seconds since it began to fall, and below 0 it waits for its turn. */
interface Fall {
  age: number;
  height: number;
}

function heightAt({ age, height }: Fall): number {
  return height * (1 - (Math.max(0, age) / fallsFor) ** 2);
}

const fallsFor = 0.3;
const comesIntoSightFor = 0.05;
const hopsFor = 0.17;
