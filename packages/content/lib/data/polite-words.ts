import { particleScript } from "./particles.ts";
import type { Particle, Syllable, Voice } from "../schema.ts";

/** The polite word that ends a statement, in Thai script and as one Sound Spelling syllable. */
export interface PoliteWord {
  readonly thai: string;
  readonly syllable: Syllable;
}

/** The polite word of each voice, as Settings offers it. */
export const politeWords = {
  male: politeWord("kráp", "high"),
  female: politeWord("kâ", "falling"),
} as const satisfies Readonly<Record<Voice, PoliteWord>>;

function politeWord(particle: Particle, tone: Syllable["tone"]): PoliteWord {
  return {
    thai: particleScript[particle],
    syllable: { soundSpelling: particle, tone, joinsNext: false },
  };
}
