import { lineWords, type WordedLine } from "./line-words.ts";
import type { PhraseLine } from "./schema.ts";

/** A tip around the sounds of a line that it says. */
export interface PartsOfTip {
  readonly before: string;
  /** The sounds as the tip writes them, which may begin with a capital. */
  readonly sounds: string;
  readonly after: string;
}

/** Finds a line in a tip by its sounds without the polite word, or `undefined` where the tip doesn't say it. */
export function partsOfTip(
  tip: string,
  line: Pick<PhraseLine, "particle" | "syllables">,
): PartsOfTip | undefined {
  const sounds = soundsOf(line);
  const at = placeOf(sounds, tip);
  if (at === undefined) return undefined;
  const end = at + sounds.length;
  return { before: tip.slice(0, at), sounds: tip.slice(at, end), after: tip.slice(end) };
}

const known = new WeakMap<WordedLine, string>();

function soundsOf(line: WordedLine): string {
  const before = known.get(line);
  if (before !== undefined) return before;
  const now = lineWords(line)
    .filter(({ isParticle }) => !isParticle)
    .map(({ syllables }) => syllables.map(({ soundSpelling }) => soundSpelling).join("-"))
    .join(" ");
  known.set(line, now);
  return now;
}

function placeOf(sounds: string, tip: string): number | undefined {
  const text = tip.toLowerCase();
  let at = text.indexOf(sounds);
  while (at !== -1) {
    if (!isLetter(text.at(at - 1), at > 0) && !isLetter(text.at(at + sounds.length), true)) {
      return at;
    }
    at = text.indexOf(sounds, at + 1);
  }
  return undefined;
}

function isLetter(character: string | undefined, isThere: boolean): boolean {
  return isThere && character !== undefined && /[\p{L}\p{M}-]/u.test(character);
}
