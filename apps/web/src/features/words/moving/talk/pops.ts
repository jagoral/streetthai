import type { Act } from "../hobbies/acting.ts";

/** A part jumps up out of nothing in the first step, and may be gone again at a moment of the second. */
export function pops(at: number, goneAt?: number): Act {
  return {
    0: { o: 0, sx: 0.2, sy: 0.2 },
    1: [
      [at, {}],
      [at + 1, { o: 1 }],
      [at + 260, { sx: 1, sy: 1 }, "over"],
    ],
    ...(goneAt === undefined ? {} : { 2: [[goneAt, { o: 0 }]] }),
  };
}
