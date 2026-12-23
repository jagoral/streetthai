import type { Particle, Syllable, Voice } from "@streetthai/content";
import type { PhraseBrief } from "./briefs.ts";
import {
  allergyWord,
  bannedWords,
  particleWords,
  wordsBeforeHighParticle,
} from "./data/thai-rules.ts";
import { knownSpellings } from "./data/known-spellings.ts";
import type { GeneratedLine } from "./parse/generated.ts";
import { soundSpellingProblems } from "./sound-spelling.ts";

/** Whether a line must end with its particle, as learner lines do, or may go without, as replies do. */
export type ParticleRule = "required" | "optional";

/** Everything wrong with one generated line in one voice, each problem prefixed with `where`. */
export function lineProblems(
  where: string,
  voice: Voice,
  sentence: PhraseBrief["sentence"],
  line: GeneratedLine,
  particleRule: ParticleRule = "required",
): readonly string[] {
  return [
    ...scriptProblems(line),
    ...line.words.flatMap((word) => wordProblems(voice, word)),
    ...endingProblems(voice, sentence, line, particleRule),
  ].map((problem) => `${where}: ${problem}`);
}

export function syllablesOf(line: GeneratedLine): Syllable[] {
  return line.words.flatMap((word) =>
    word.syllables.map((syllable, index) => ({
      ...syllable,
      joinsNext: index < word.syllables.length - 1,
    })),
  );
}

function scriptProblems(line: GeneratedLine): string[] {
  return onlyThaiAndSpaces.test(line.thai)
    ? []
    : ["the Thai holds something other than Thai script and spaces."];
}

function wordProblems(voice: Voice, word: GeneratedLine["words"][number]): string[] {
  const problems = word.syllables.flatMap((syllable) =>
    soundSpellingProblems(syllable.soundSpelling, syllable.tone),
  );
  if (bannedWords.includes(word.thai) || word.thai.includes(allergyWord)) {
    problems.push(`"${word.thai}" is banned.`);
  }
  const known = knownSpellings.get(word.thai);
  const spelling = word.syllables.map((syllable) => syllable.soundSpelling).join("-");
  if (known !== undefined && spelling !== known) {
    problems.push(`"${word.thai}" is spelled ${known}, not ${spelling}.`);
  }
  const particle = particleOf(word.thai);
  if (particle !== undefined) {
    if ((particle === "kráp") !== (voice === "male")) {
      problems.push(`"${word.thai}" belongs to the other voice.`);
    }
    if (word.syllables.length !== 1 || word.syllables[0]?.soundSpelling !== particle) {
      problems.push(`"${word.thai}" is spelled ${particle}.`);
    }
  }
  return problems;
}

export function spacingProblems(where: string, line: GeneratedLine): readonly string[] {
  return line.thai.includes(" ") ? [`${where}: write the line without _.`] : [];
}

function endingProblems(
  voice: Voice,
  sentence: PhraseBrief["sentence"],
  line: GeneratedLine,
  rule: ParticleRule,
): string[] {
  const particle = particleEnding(line);
  if (particle === undefined && rule === "optional") return [];
  const softened = wordsBeforeHighParticle.includes(line.words.at(-2)?.thai ?? "");
  const female = sentence === "question" || softened ? "ká" : "kâ";
  const expected: Particle = voice === "male" ? "kráp" : female;
  return particle === expected ? [] : [`the line must end with ${expected}.`];
}

/** The polite particle a line ends with, if any. */
export function particleEnding(line: GeneratedLine): Particle | undefined {
  return particleOf(line.words.at(-1)?.thai ?? "");
}

function particleOf(thai: string): Particle | undefined {
  if (thai === particleWords.kráp) return "kráp";
  if (thai === particleWords.kâ) return "kâ";
  if (thai === particleWords.ká) return "ká";
  return undefined;
}

const onlyThaiAndSpaces = /^[\p{Script=Thai} ]+$/u;
