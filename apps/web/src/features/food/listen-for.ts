import { lineWords, type DishSentence } from "@streetthai/content";
import type { Tone } from "@streetthai/ui";

export interface ListenFor {
  /** The Sound Spelling of the syllable to listen for. */
  readonly sound: string;
  /** What its tone is. */
  readonly tone: string;
}

/**
 * The syllable whose tone is easiest to hear in a sentence, for somebody who compares their voice with it: a rising one
 * first. The polite word is in every sentence, so it never counts. A sentence with mid tones alone has none.
 */
export function listenFor(sentence: DishSentence): ListenFor | undefined {
  const syllables = lineWords(sentence)
    .filter(({ isParticle }) => !isParticle)
    .flatMap((word) => word.syllables);
  for (const [tone, says] of clearest) {
    const found = syllables.find((syllable) => syllable.tone === tone);
    if (found !== undefined) return { sound: found.soundSpelling, tone: says };
  }
  return undefined;
}

const clearest: readonly (readonly [Tone, string])[] = [
  ["rising", "a rising tone. It dips first."],
  ["falling", "a falling tone."],
  ["low", "a low tone."],
  ["high", "a high tone."],
];
