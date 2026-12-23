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

/** Everything wrong with one generated line in one voice, each problem prefixed with `where`. */
export function lineProblems(
  where: string,
  voice: Voice,
  sentence: PhraseBrief["sentence"],
  line: GeneratedLine,
): readonly string[] {
  return [
    ...scriptProblems(line),
    ...line.words.flatMap((word) => wordProblems(voice, word)),
    ...endingProblems(voice, sentence, line),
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
  const problems: string[] = [];
  if (!onlyThaiAndSpaces.test(line.thai)) {
    problems.push("the Thai holds something other than Thai script and spaces.");
  }
  if (withoutSpaces(line.words.map((word) => word.thai).join("")) !== withoutSpaces(line.thai)) {
    problems.push("the words do not add up to the Thai line.");
  }
  return problems;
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
  return line.thai.includes(" ") ? [`${where}: write the line without spaces between words.`] : [];
}

function endingProblems(
  voice: Voice,
  sentence: PhraseBrief["sentence"],
  line: GeneratedLine,
): string[] {
  const lastWord = particleOf(line.words.at(-1)?.thai ?? "");
  if (line.particle === null) {
    return lastWord === undefined ? [] : ["the line ends with a particle it does not declare."];
  }
  const softened = wordsBeforeHighParticle.includes(line.words.at(-2)?.thai ?? "");
  const female = sentence === "question" || softened ? "ká" : "kâ";
  const expected: Particle = voice === "male" ? "kráp" : female;
  return line.particle === expected && lastWord === expected
    ? []
    : [`the line must end with ${expected}.`];
}

function particleOf(thai: string): Particle | undefined {
  if (thai === particleWords.kráp) return "kráp";
  if (thai === particleWords.kâ) return "kâ";
  if (thai === particleWords.ká) return "ká";
  return undefined;
}

function withoutSpaces(text: string): string {
  return text.replace(/\s/gu, "");
}

const onlyThaiAndSpaces = /^[\p{Script=Thai} ]+$/u;
