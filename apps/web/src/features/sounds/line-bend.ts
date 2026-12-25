import { toneStrokePoint, type Tone } from "@streetthai/ui";

/** One frame of the line that goes from one word to the next and bends into its tone. */
export interface BentLine {
  /** How much of the way is done: place, shape and colour share it. */
  readonly share: number;
  readonly path: string;
  /** How visible the letters of the second word are. They come up from half of the way on. */
  readonly letters: number;
}

/** When the line has arrived and the second word sounds, in ms. */
export const bendTime = 400;
/** How visible a word is that waits as a trace. */
export const traceStrength = 0.12;

/** The line `ms` after the first word has ended. */
export function bendAt(from: Tone, to: Tone, ms: number): BentLine {
  const share = ms >= bendTime ? 1 : springShare(ms);
  const up = Math.max(0, share * 2 - 1);
  return {
    share,
    path: bentPath(from, to, share),
    letters: traceStrength + (1 - traceStrength) * up,
  };
}

/** A stroke between the shapes of two tones, in the unit square of `toneStrokePath`. */
function bentPath(from: Tone, to: Tone, share: number): string {
  const [start, control, end] = [0, 0.5, 1].map((at) => {
    const [one, other] = [toneStrokePoint(from, at), toneStrokePoint(to, at)];
    return { x: one.x + (other.x - one.x) * share, y: one.y + (other.y - one.y) * share };
  });
  if (start === undefined || control === undefined || end === undefined) return "";
  const bend = {
    x: 2 * control.x - (start.x + end.x) / 2,
    y: 2 * control.y - (start.y + end.y) / 2,
  };
  return `M${start.x} ${start.y}Q${bend.x} ${bend.y} ${end.x} ${end.y}`;
}

/** A critically damped spring with a response of 0.36 s, which has arrived when the time is over. */
function springShare(ms: number): number {
  return springAt(Math.max(0, ms)) / springAt(bendTime);
}

function springAt(ms: number): number {
  const passed = ((2 * Math.PI) / 360) * ms;
  return 1 - (1 + passed) * Math.exp(-passed);
}
