import type { thaiSyllables } from "@streetthai/content";
import { repeatMark } from "./data/thai-rules.ts";

type SyllableSpans = ReturnType<typeof thaiSyllables>;

export interface WrittenOut {
  readonly text: string;
  readonly spans: SyllableSpans;
}

/**
 * The line with every mai yamok replaced by the syllable it repeats, because forced alignment gives
 * the mark itself almost no time.
 */
export function writeOutRepeats(thai: string, spans: SyllableSpans): WrittenOut {
  let text = "";
  let copied = 0;
  let repeated = "";
  const moved = spans.map(({ from, to }) => {
    text += thai.slice(copied, from);
    const start = text.length - Math.max(0, copied - from);
    const letters = thai.slice(from, to);
    if (letters !== repeatMark) repeated = letters;
    text += letters === repeatMark ? repeated : thai.slice(Math.max(copied, from), to);
    copied = to;
    return { from: start, to: text.length };
  });
  return { text: text + thai.slice(copied), spans: moved };
}
