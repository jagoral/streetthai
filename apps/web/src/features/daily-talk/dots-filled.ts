/** How many dots count the time while the Learner speaks. */
export const dotCount = 16;

/**
 * How many dots are full after `ms` of speaking, for a line whose recording takes `recordingMs`. The dots follow the
 * clock and never the voice, because the app hears nobody. The last one stays empty until the Learner ends the turn.
 */
export function dotsFilled(ms: number, recordingMs: number): number {
  const evenly = recordingMs * unhurried;
  if (ms < evenly) return Math.floor((ms / evenly) * dotsInLine);
  return Math.min(dotCount - 1, dotsInLine + Math.floor((ms - evenly) / 1000));
}

/** Somebody who learns takes about this many times as long as the recording. */
const unhurried = 1.5;
const dotsInLine = 12;
