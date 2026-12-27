import {
  clipTimingSchema,
  thaiSyllables,
  type ClipTiming,
  type StudioPack,
} from "@streetthai/content";
import type { Align, Alignment } from "./adapters.ts";
import { mapPackLines } from "./map-lines.ts";
import type { ReadSound } from "./loudness.ts";
import { clipSeconds } from "./mastering.ts";
import { endWithVoice } from "./voice-end.ts";
import { writeOutRepeats, type WrittenOut } from "./write-out-repeats.ts";

export interface TimingAdapters {
  /** Reads a clip by the URL its line gives it: a public address, or a path in the draft folder. */
  readonly readClip: (url: string) => Promise<Uint8Array>;
  readonly align: Align;
  readonly readSound: ReadSound;
}

/** Thrown when some clips cannot be timed. It names every one, and no timing is guessed. */
export class ClipTimingError extends Error {
  readonly problems: readonly string[];

  constructor(problems: readonly string[]) {
    super(`Some clips have no timing:\n${problems.map((problem) => `  - ${problem}`).join("\n")}`);
    this.name = "ClipTimingError";
    this.problems = problems;
  }
}

/**
 * Adds to each clip a ball can ride when it says each syllable: phrase lines, Reply Variants and
 * dish sentences. Prices are left out. A clip that already has its timing keeps it, and no clip or
 * clip address changes.
 */
export async function timeClips(pack: StudioPack, adapters: TimingAdapters): Promise<StudioPack> {
  const problems: string[] = [];

  const timed = await mapPackLines(pack, async (line, { rides }) => {
    const { clip } = line;
    if (!rides || clip === undefined || clip.timing !== undefined) return line;
    try {
      const mp3 = await adapters.readClip(clip.url);
      const spoken = writeOutRepeats(line.thai, thaiSyllables(line.thai, line.syllables));
      const alignment = await adapters.align(spoken.text, mp3);
      const aligned = timingOf(spoken, alignment, clipSeconds(mp3));
      const timing = await endWithVoice(aligned, cutShort(spoken, alignment), () =>
        adapters.readSound(mp3),
      );
      return { ...line, clip: { ...clip, timing } };
    } catch (error) {
      problems.push(`${clip.url}: ${error instanceof Error ? error.message : String(error)}`);
      return line;
    }
  });
  if (problems.length > 0) throw new ClipTimingError(problems);
  return timed;
}

/**
 * A syllable starts with its first written letter, also when that is a vowel said after its
 * consonant, because the alignment gives letters their times in writing order.
 */
function timingOf({ text, spans }: WrittenOut, alignment: Alignment, length: number): ClipTiming {
  if (alignment.map((character) => character.text).join("") !== text) {
    throw new AlignmentError(`The alignment is not of "${text}".`);
  }
  const seconds = hundredths(length);
  const starts = spans.map(({ from }) => hundredths(alignment[from]?.start ?? Number.NaN));
  const ends = spans.map(({ to }, index) =>
    Math.min(hundredths(alignment[to - 1]?.end ?? Number.NaN), starts[index + 1] ?? seconds),
  );
  const timing = clipTimingSchema.safeParse({ starts, ends, length: seconds });
  if (!timing.success) {
    throw new AlignmentError(`The alignment of "${text}" does not run forward inside the clip.`);
  }
  return timing.data;
}

/** The syllables whose last letter has no length. */
function cutShort({ spans }: WrittenOut, alignment: Alignment): readonly number[] {
  return spans.flatMap(({ to }, index) => {
    const last = alignment[to - 1];
    return last !== undefined && last.end <= last.start ? [index] : [];
  });
}

class AlignmentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AlignmentError";
  }
}

function hundredths(value: number): number {
  return Math.round(value * 100) / 100;
}
