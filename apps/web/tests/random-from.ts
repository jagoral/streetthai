import type { Random } from "../src/lib/shuffled.ts";

/** Numbers that look random and are the same for the same `seed`. */
export function randomFrom(seed: number): Random {
  let state = seed;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

/** Leaves everything in the order it was given. */
export const unmixed: Random = () => 0;
