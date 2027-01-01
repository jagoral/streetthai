export const dotCount = 16;
/** The row of dots: the size of one, their distance from middle to middle, and the height of the row, in px. */
export const dotRow = { dot: 10, step: 19, height: 24 } as const;

/**
 * How many dots are full after `ms` of speaking, for a line whose recording takes `recordingMs`. The dots follow the
 * clock and never the voice, because the app hears nobody. The last one stays empty until the Learner ends the turn.
 */
export function dotsFilled(ms: number, recordingMs: number): number {
  const evenly = recordingMs * learnerTimesRecording;
  if (ms < evenly) return Math.floor((ms / evenly) * dotsInLine);
  return Math.min(dotCount - 1, dotsInLine + Math.floor((ms - evenly) / 1000));
}

const learnerTimesRecording = 1.5;
const dotsInLine = 12;
