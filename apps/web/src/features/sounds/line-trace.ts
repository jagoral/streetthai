import type { Tone } from "@streetthai/ui";
import { bendAt, bendTime, traceStrength, type BentLine } from "./line-bend.ts";

/** How the second word of the first screen looks on this frame. All strengths run from 0 to 1. */
export interface TraceLook {
  readonly letters: number;
  /** Its own line while nothing bends, and what is left of it while the line of the first word comes. */
  readonly line: number;
  /** The line on its way from the first word, and `undefined` when none is. */
  readonly bend: BentLine | undefined;
}

/**
 * The second word of the first screen in motion: it fades to a trace while the first one sounds, and then
 * the line of the first word comes over and bends into its tone. Call anything at any moment.
 */
export interface LineTrace {
  readonly isStill: boolean;
  /** The first word sounds. */
  fade(): void;
  /** The first word has ended, and its line sets off. */
  bend(): void;
  /** Nothing is said any more: a line on its way arrives, and both words stand there. */
  settle(): void;
  advance(ms: number): void;
  look(): TraceLook;
}

export function createLineTrace(from: Tone, to: Tone): LineTrace {
  let letters = 1;
  let line = 1;
  let goal = 1;
  let passed: number | undefined;
  let isLeft = false;

  return {
    get isStill() {
      return passed === undefined && letters === goal && line === goal;
    },
    fade() {
      goal = traceStrength;
    },
    bend() {
      passed ??= 0;
      goal = 1;
      isLeft = false;
    },
    settle() {
      goal = 1;
      isLeft = true;
    },
    advance(ms) {
      if (passed === undefined) {
        const by = ((1 - traceStrength) * ms) / fadeTime;
        letters = towards(letters, goal, by);
        line = towards(line, goal, by);
        return;
      }
      passed += ms;
      line = towards(line, 0, (traceStrength * ms) / ghostTime);
      const risen = bendAt(from, to, passed).letters;
      const back = isLeft ? letters + ((1 - traceStrength) * ms) / fadeTime : 0;
      letters = Math.min(1, Math.max(letters, risen, back));
      if (passed < bendTime) return;
      passed = undefined;
      [letters, line] = [1, 1];
    },
    look: () => ({
      letters,
      line,
      bend: passed === undefined ? undefined : bendAt(from, to, passed),
    }),
  };
}

const fadeTime = 120;
const ghostTime = 90;

function towards(at: number, goal: number, by: number): number {
  return at < goal ? Math.min(goal, at + by) : Math.max(goal, at - by);
}
