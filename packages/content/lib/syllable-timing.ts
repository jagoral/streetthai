import type { Syllable } from "./schema.ts";

/**
 * Where a playing Audio Clip is, in seconds of media time: `position` runs from 0 to `length` at
 * every playback speed. `length` is finite and above 0.
 */
export interface ClipTime {
  readonly position: number;
  readonly length: number;
}

/** The syllable being spoken: its index in the line and how far along it the voice is, 0 to 1. */
export interface SyllableMoment {
  readonly index: number;
  readonly progress: number;
}

/**
 * The syllable a clip of `syllables` is speaking at `time`. The syllables share the whole clip, and
 * one with a long vowel gets twice the time of one with a short vowel. Each moment belongs to one
 * syllable: where two meet, to the later one. A position outside the clip counts as its nearest
 * end. Returns `undefined` when there are no syllables.
 */
export function syllableAt(
  syllables: readonly Syllable[],
  time: ClipTime,
): SyllableMoment | undefined {
  const shares = syllables.map(estimatedShare);
  const total = shares.reduce((sum, share) => sum + share, 0);
  const elapsed = clampToUnit(time.position / time.length) * total;
  let start = 0;
  for (const [index, share] of shares.entries()) {
    if (elapsed < start + share || index === shares.length - 1) {
      return { index, progress: clampToUnit((elapsed - start) / share) };
    }
    start += share;
  }
  return undefined;
}

// SHORTCUT: time is estimated from vowel length; use real word timings when clips carry them.
function estimatedShare({ soundSpelling }: Syllable): number {
  const letters = soundSpelling.normalize("NFD").replaceAll(/\p{Mark}/gu, "");
  return longVowel.test(letters) ? 2 : 1;
}

const longVowel = /([aeiouɔəɛʉ])\1|ia|ʉa|ua/u;

function clampToUnit(value: number): number {
  return Math.min(1, Math.max(0, value));
}
