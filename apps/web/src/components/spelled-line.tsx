import type { Syllable } from "@streetthai/content";
import { toneText, wordsOfLine } from "./tone-syllables.tsx";

export interface SpelledLineProps {
  syllables: readonly Syllable[];
}

/** The words of a line in the colours of their tones, without strokes. The element around it sets the gaps. */
export function SpelledLine({ syllables }: SpelledLineProps) {
  return wordsOfLine(syllables).map((word, index) => (
    <span key={index} className="min-w-0">
      {word.map(({ soundSpelling, tone, ownScale }, place) => (
        <span key={place} className={ownScale === undefined ? toneText[tone] : "font-interface"}>
          {place > 0 && <span className="text-muted-foreground">-</span>}
          {soundSpelling}
        </span>
      ))}
    </span>
  ));
}
