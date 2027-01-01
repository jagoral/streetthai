import type { RideMotion } from "../src/ride/ride-motion.ts";

/** Frames a test draws by hand: nothing moves until `advance`, however long the test takes. */
export class FakeRideMotion implements RideMotion {
  constructor(isReduced = false) {
    this.#isReduced = isReduced;
  }

  reduced(): boolean {
    return this.#isReduced;
  }

  nextFrame(draw: (time: number) => void): () => void {
    this.#waiting.add(draw);
    return () => this.#waiting.delete(draw);
  }

  /** Draws one frame, `ms` after the one before. */
  advance(ms = 0): void {
    this.#time += ms;
    const draws = [...this.#waiting];
    this.#waiting.clear();
    for (const draw of draws) draw(this.#time);
  }

  /** The time of the last frame, in ms. */
  now(): number {
    return this.#time;
  }

  /** Whether anything still asks for frames. */
  get running(): boolean {
    return this.#waiting.size > 0;
  }

  readonly #waiting = new Set<(time: number) => void>();
  readonly #isReduced: boolean;
  #time = 1000;
}
