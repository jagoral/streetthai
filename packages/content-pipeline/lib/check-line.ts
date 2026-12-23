import type { Particle, Syllable, Voice } from "@streetthai/content";
import type { PhraseBrief } from "./briefs.ts";
import { knownSpellings } from "./data/known-spellings.ts";
import {
  allergyWord,
  bannedWords,
  particleWords,
  wordsBeforeHighParticle,
} from "./data/thai-rules.ts";
import type { GeneratedLine, GeneratedWord } from "./parse/generated.ts";
import { soundSpellingProblems } from "./sound-spelling.ts";

/** Whether a line must end politely, as learner lines do, or may go without, as replies do. */
export type ParticleRule = "required" | "optional";

/** Everything wrong with one generated line, each problem prefixed with `where`. */
export function lineProblems(
  where: string,
  line: GeneratedLine,
  particleRule: ParticleRule = "required",
): readonly string[] {
  return [
    ...(onlyThaiAndSpaces.test(line.thai)
      ? []
      : ["the Thai holds something other than Thai script and spaces."]),
    ...line.words.flatMap(wordProblems),
    ...(line.polite || particleRule === "optional" ? [] : ["the line must end with *."]),
  ].map((problem) => `${where}: ${problem}`);
}

export function spacingProblems(where: string, line: GeneratedLine): readonly string[] {
  return line.thai.includes(" ") ? [`${where}: write the line without _.`] : [];
}

export interface SpokenLine {
  readonly thai: string;
  readonly particle?: Particle;
  readonly syllables: readonly Syllable[];
}

/** The line as one voice says it, with the particle chapter 06 pairs with the voice and sentence. */
export function spokenBy(
  voice: Voice,
  sentence: PhraseBrief["sentence"],
  line: GeneratedLine,
): SpokenLine {
  const syllables = line.words.flatMap((word) =>
    word.syllables.map((syllable, index) => ({
      ...syllable,
      joinsNext: index < word.syllables.length - 1,
    })),
  );
  if (!line.polite) return { thai: line.thai, syllables };
  const softened = wordsBeforeHighParticle.includes(line.words.at(-1)?.thai ?? "");
  const female = sentence === "question" || softened ? "ká" : "kâ";
  const particle = voice === "male" ? "kráp" : female;
  return {
    thai: `${line.thai}${particleWords[particle]}`,
    particle,
    syllables: [
      ...syllables,
      { soundSpelling: particle, tone: particle === "kâ" ? "falling" : "high", joinsNext: false },
    ],
  };
}

function wordProblems(word: GeneratedWord): string[] {
  const problems = word.syllables.flatMap((syllable) =>
    soundSpellingProblems(syllable.soundSpelling, syllable.tone),
  );
  if (bannedWords.includes(word.thai) || word.thai.includes(allergyWord)) {
    problems.push(`"${word.thai}" is banned.`);
  }
  if (particleScripts.includes(word.thai)) {
    problems.push(`write * instead of "${word.thai}", at the end of the line only.`);
  }
  const known = knownSpellings.get(word.thai);
  const spelling = word.syllables.map((syllable) => syllable.soundSpelling).join("-");
  if (known !== undefined && spelling !== known) {
    problems.push(`"${word.thai}" is spelled ${known}, not ${spelling}.`);
  }
  return problems;
}

const particleScripts: readonly string[] = Object.values(particleWords);
const onlyThaiAndSpaces = /^[\p{Script=Thai} ]+$/u;
