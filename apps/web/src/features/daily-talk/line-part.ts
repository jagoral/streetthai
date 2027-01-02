import { lineWords, matchWords, type LineWord, type WordLine } from "@streetthai/content";

/**
 * The words of `line` that `other` does not have, from the first to the last of them, without the polite word. They are
 * all its words when the two have none in common, or the same ones.
 */
export function differingWords(line: WordLine, other: WordLine): readonly LineWord[] {
  const words = lineWords(line);
  const matches = matchWords(lineWords(other), words);
  const isOther = (_: LineWord, index: number) => matches[index] === undefined;
  const between = words.slice(words.findIndex(isOther), words.findLastIndex(isOther) + 1);
  const differing = between.filter(isSaid);
  return differing.length > 0 ? differing : words.filter(isSaid);
}

/** Some words of a line as a line of their own, without a sound. */
export function lineOfWords(line: WordLine, words: readonly LineWord[]): WordLine {
  const hasParticle = words.some(({ isParticle }) => isParticle);
  const meanings = words.flatMap(({ meaning }) => (meaning === undefined ? [] : [meaning]));
  return {
    thai: line.thai,
    syllables: words.flatMap(({ syllables }) => [...syllables]),
    ...(hasParticle && line.particle !== undefined && { particle: line.particle }),
    ...(line.wordMeanings !== undefined && { wordMeanings: meanings }),
  };
}

/** A word as a screen reader says it, such as "mâak, very much, falling tone". */
export function nameOf({ syllables }: LineWord, meaning: string | undefined): string {
  const sounds = syllables.map(({ soundSpelling }) => soundSpelling).join("-");
  const tones = syllables.map(({ tone }) => `${tone} tone`).join(", ");
  return [sounds, meaning, tones].filter((part) => part !== undefined).join(", ");
}

function isSaid({ isParticle }: LineWord): boolean {
  return !isParticle;
}
