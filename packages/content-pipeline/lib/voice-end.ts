import type { ClipTiming } from "@streetthai/content";
import { loudness, silence, step } from "./loudness.ts";

/** Thrown when the sound does not show where a syllable ends. No end is guessed. */
export class VoiceEndError extends Error {
  constructor(from: number, to: number) {
    super(`The sound between ${from} and ${to} seconds does not show where the syllable ends.`);
    this.name = "VoiceEndError";
  }
}

/**
 * Forced alignment can give the last letter of a syllable no length. The rest of the syllable then falls into the
 * gap behind it. For each syllable in `cutShort` the sound itself gives the end: where the voice becomes quiet, or
 * the start of the next syllable when it does not. An end only moves later, and all other times stay. A voice that
 * comes back before the next syllable shows no clear end and throws `VoiceEndError`.
 */
export async function endWithVoice(
  timing: ClipTiming,
  cutShort: readonly number[],
  sound: () => Promise<Int16Array>,
): Promise<ClipTiming> {
  const next = (index: number) => timing.starts[index + 1] ?? timing.length;
  const open = cutShort.filter((index) => next(index) > (timing.ends[index] ?? timing.length));
  if (open.length === 0) return timing;
  const levels = loudness(await sound());
  const ends = timing.ends.map((end, index) =>
    open.includes(index) ? voiceEnd(levels, end, next(index)) : end,
  );
  return { ...timing, ends };
}

function voiceEnd(levels: readonly number[], from: number, to: number): number {
  const peak = levels.reduce((most, level) => Math.max(most, level), silence);
  const isLoud = levels
    .slice(Math.round(from / step), Math.round(to / step))
    .map((level) => level > peak - loudWithin);
  const quiet = isLoud.findIndex((_, at) => {
    const pause = isLoud.slice(at, at + pauseSteps);
    return pause.length === pauseSteps && !pause.includes(true);
  });
  if (quiet === -1) return to;
  const again = isLoud.slice(quiet).filter(Boolean).length;
  if (again >= pauseSteps) throw new VoiceEndError(from, to);
  return Math.round((from + quiet * step) * 100) / 100;
}

/** In dB: how far under the loudest moment of the clip the voice still sounds. */
const loudWithin = 18;

/** In steps: a shorter quiet moment is inside a sound, and a shorter loud one is a noise. */
const pauseSteps = 4;
