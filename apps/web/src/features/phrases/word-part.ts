import type { Clip, LineWord } from "@streetthai/content";
import type { ClipPart } from "../../audio/part-player.ts";

/**
 * When the clip says a word, or nothing when nobody has timed the clip and for the Learner's own word. The
 * measured start of a word is where its vowel begins. So at the start of the line and after a pause the part
 * begins earlier, and its first sound, such as "s" or "m", is heard whole. The word before stays out.
 */
export function wordPart(
  clip: Clip | undefined,
  { from, syllables }: Pick<LineWord, "from" | "syllables">,
): ClipPart | undefined {
  if (syllables.some(({ ownScale }) => ownScale !== undefined)) return undefined;
  const { starts = [], ends = [] } = clip?.timing ?? {};
  const start = starts[from];
  const end = ends[from + syllables.length - 1];
  if (start === undefined || end === undefined) return undefined;
  const before = ends[from - 1];
  const quietFrom = before === undefined ? 0 : before + fadesFor;
  return { from: Math.min(start, Math.max(quietFrom, start - firstSound)), to: end };
}

/** The most, in seconds, that a first sound begins before the measured start of its word. */
const firstSound = 0.2;

/** How long, in seconds, a word can still be heard after its measured end. */
const fadesFor = 0.15;
