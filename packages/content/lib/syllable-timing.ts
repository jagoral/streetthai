import type { Clip, ClipTiming, Syllable } from "./schema.ts";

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

/** What `syllableAt` needs of a line: its syllables, and the clip that says them. */
export interface SpokenLine {
  readonly syllables: readonly Syllable[];
  readonly clip?: Clip | undefined;
}

/**
 * The syllable the clip of `line` is speaking at `time`, from the times measured in that clip. In a
 * pause the voice stays at the end of the syllable before it, and before the first word at the start
 * of the line. Where two syllables meet, the moment belongs to the later one. A clip without
 * measured times is shared out by vowel length instead: a long vowel gets twice the time of a short
 * one, and a position outside the clip counts as its nearest end. Returns `undefined` when there are
 * no syllables.
 */
export function syllableAt(
  { syllables, clip }: SpokenLine,
  time: ClipTime,
): SyllableMoment | undefined {
  if (syllables.length === 0) return undefined;
  const { starts, ends } = clip?.timing ?? estimatedTiming(syllables, time.length);
  const index = Math.max(
    0,
    starts.findLastIndex((start) => start <= time.position),
  );
  const start = starts[index] ?? 0;
  const end = ends[index] ?? time.length;
  return { index, progress: clampToUnit((time.position - start) / (end - start)) };
}

// SHORTCUT: guesses from vowel length and ignores pauses; drop it once every clip carries its timing.
function estimatedTiming(syllables: readonly Syllable[], length: number): ClipTiming {
  const shares = syllables.map(estimatedShare);
  const total = shares.reduce((sum, share) => sum + share, 0);
  let spoken = 0;
  const starts = shares.map((share) => {
    const start = (spoken / total) * length;
    spoken += share;
    return start;
  });
  return { starts, ends: [...starts.slice(1), length], length };
}

function estimatedShare({ soundSpelling }: Syllable): number {
  const letters = soundSpelling.normalize("NFD").replaceAll(/\p{Mark}/gu, "");
  return longVowel.test(letters) ? 2 : 1;
}

const longVowel = /([aeiouɔəɛʉ])\1|ia|ʉa|ua/u;

function clampToUnit(value: number): number {
  return Math.min(1, Math.max(0, value));
}
