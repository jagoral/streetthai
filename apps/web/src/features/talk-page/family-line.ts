import { lineWords, particleScript, type WordLine } from "@streetthai/content";
import { withQuietPart } from "../../audio/quiet-part.ts";

/**
 * A line as somebody says it to their own family, without the polite word at its end. A recording without measured times
 * stays whole, in writing too, so that both always say the same.
 */
export function asToFamily(line: WordLine): WordLine {
  const { clip, particle, ...rest } = line;
  const polite = lineWords(line).at(-1);
  const from = clip?.timing?.ends[(polite?.from ?? 0) - 1];
  if (clip?.timing === undefined || particle === undefined || from === undefined) return line;
  if (polite?.isParticle !== true) return line;
  const { starts, ends, length } = clip.timing;
  return {
    ...rest,
    thai: withoutLast(rest.thai, particleScript[particle]),
    syllables: rest.syllables.slice(0, polite.from),
    clip: {
      ...clip,
      url: withQuietPart(clip.url, { from, to: length }),
      timing: { starts: starts.slice(0, polite.from), ends: ends.slice(0, polite.from), length },
    },
  };
}

function withoutLast(text: string, word: string): string {
  const at = text.lastIndexOf(word);
  return at < 0 ? text : `${text.slice(0, at)}${text.slice(at + word.length)}`.trim();
}
