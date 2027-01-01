import { particleScript, type Particle, type Syllable, type Voice } from "@streetthai/content";
import type { PhraseBrief } from "./parse/manifest.ts";
import { knownSpellings } from "./data/known-spellings.ts";
import {
  allergyWord,
  allowedBefore,
  bannedWords,
  embeddingWord,
  femalePronoun,
  malePronoun,
  questionWords,
  wordsBeforeHighParticle,
  wordsThatStandAlone,
  wordsWithSuchAnEnding,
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
    ...line.words.flatMap((word, index) => wordProblems(word, line.words[index + 1])),
    ...(line.polite || particleRule === "optional" ? [] : ["the line must end with *."]),
  ].map((problem) => `${where}: ${problem}`);
}

/** A Learner reads what each word of their own line and of a price means, so none may go without. */
export function meaningProblems(where: string, line: GeneratedLine): readonly string[] {
  return line.words
    .filter(({ meaning }) => meaning === undefined)
    .map(({ thai }) => `${where}: give the meaning of "${thai}", as in thai=sound:tone=meaning.`);
}

export function spacingProblems(where: string, line: GeneratedLine): readonly string[] {
  return line.thai.includes(" ") ? [`${where}: write the line without _.`] : [];
}

/** A line both voices share must fit both, so it cannot hold a pronoun only one of them uses. */
export function sharedLineProblems(where: string, line: GeneratedLine): readonly string[] {
  return line.words
    .filter((word) => saysMaleI(word) || word.thai === femalePronoun)
    .map(({ thai }) => `${where}: "${thai}" fits one voice only.`);
}

/** Problems in a line that only one voice says. */
export function ownLineProblems(
  where: string,
  voice: Voice,
  line: GeneratedLine,
): readonly string[] {
  const [who, isWrong] =
    voice === "female"
      ? ["a woman", saysMaleI]
      : ["a man", ({ thai }: GeneratedWord) => thai === femalePronoun];
  const wrong = line.words.find(isWrong);
  return wrong === undefined ? [] : [`${where}: ${who} does not say "${wrong.thai}".`];
}

export interface SpokenLine {
  readonly thai: string;
  readonly particle?: Particle;
  readonly syllables: readonly Syllable[];
  readonly wordMeanings?: readonly string[];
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
  const meanings = line.words.flatMap(({ meaning }) => (meaning === undefined ? [] : [meaning]));
  const explained = meanings.length === 0 ? {} : { wordMeanings: meanings };
  if (!line.polite) return { thai: line.thai, syllables, ...explained };
  const female = sentence === "question" || endsHigh(line) ? "ká" : "kâ";
  const particle = voice === "male" ? "kráp" : female;
  return {
    thai: `${line.thai}${particleScript[particle]}`,
    particle,
    syllables: [
      ...syllables,
      { soundSpelling: particle, tone: particle === "kâ" ? "falling" : "high", joinsNext: false },
    ],
    ...explained,
  };
}

/** The man's word for "I" is also the everyday word for hair, which both voices say. */
function saysMaleI({ thai, meaning }: GeneratedWord): boolean {
  return thai === malePronoun && meaning !== "hair";
}

function endsHigh({ words }: GeneratedLine): boolean {
  const lastWord = words.at(-1)?.thai ?? "";
  const embedsQuestion = words.some(({ thai }) => thai === embeddingWord);
  return (
    wordsBeforeHighParticle.includes(lastWord) ||
    (questionWords.includes(lastWord) && !embedsQuestion)
  );
}

function wordProblems(word: GeneratedWord, next: GeneratedWord | undefined): string[] {
  const problems = word.syllables.flatMap((syllable) =>
    soundSpellingProblems(syllable.soundSpelling, syllable.tone),
  );
  const isBanned =
    bannedWords.includes(word.thai) &&
    (next === undefined || allowedBefore.get(word.thai) !== next.thai);
  if (isBanned || word.thai.includes(allergyWord)) {
    problems.push(`"${word.thai}" is banned.`);
  }
  if (particleScripts.includes(word.thai)) {
    problems.push(`write * instead of "${word.thai}", at the end of the line only.`);
  }
  const glued = wordsThatStandAlone.find(
    (ending) => word.thai !== ending && word.thai.endsWith(ending),
  );
  if (glued !== undefined && !wordsWithSuchAnEnding.includes(word.thai)) {
    problems.push(`write "${glued}" apart from the word before it.`);
  }
  return [...problems, ...knownSpellingProblems(word)];
}

/** Compares a word with the spellings already fixed: as a whole, or else any known word it starts or ends with. */
function knownSpellingProblems(word: GeneratedWord): string[] {
  const spoken = word.syllables.map((syllable) => syllable.soundSpelling);
  const whole = knownWords.filter(({ thai }) => thai === word.thai);
  return (whole.length > 0 ? whole : knownWords).flatMap(({ thai, spelling, length }) => {
    if (!word.thai.startsWith(thai) && !word.thai.endsWith(thai)) return [];
    const inside = spoken.length > length && !wordsWithSuchAnEnding.includes(word.thai);
    const said = [
      ...(word.thai === thai ? [spoken] : []),
      ...(inside && startsWithWord(word.thai, thai) ? [spoken.slice(0, length)] : []),
      ...(inside && word.thai.endsWith(thai) ? [spoken.slice(-length)] : []),
    ].map((syllables) => syllables.join("-"));
    return said
      .filter((candidate) => candidate !== spelling)
      .map((candidate) => `"${thai}" is spelled ${spelling}, not ${candidate}.`);
  });
}

function startsWithWord(text: string, word: string): boolean {
  return text.startsWith(word) && !/^\p{M}/u.test(text.slice(word.length));
}

const knownWords = [...knownSpellings].map(([thai, spelling]) => ({
  thai,
  spelling,
  length: spelling.split("-").length,
}));
const particleScripts: readonly string[] = Object.values(particleScript);
const onlyThaiAndSpaces = /^[\p{Script=Thai} ]+$/u;
