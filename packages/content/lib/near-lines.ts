import { lineWords, type WordedLine } from "./line-words.ts";

/**
 * Where a line sounds different from another one: in the middle, at its end, at both ends around something that they
 * share, or at its start, which also stands for two lines with at most the polite word in common.
 */
export type PlaceOfDifference = "start" | "middle" | "end" | "both-ends";

export interface HeardLine {
  readonly meaning: string;
  readonly spoken: WordedLine & { readonly thai: string };
}

export function placeOfDifference(line: HeardLine, other: HeardLine): PlaceOfDifference {
  const [one, two] = [soundsWithoutPoliteWord(line), soundsWithoutPoliteWord(other)];
  const startsAlike = one[0] === two[0];
  const endsAlike = one.at(-1) === two.at(-1);
  if (startsAlike) return endsAlike ? "middle" : "end";
  return endsAlike || !one.some((sound) => two.includes(sound)) ? "start" : "both-ends";
}

export function nearestTo<Line extends HeardLine>(
  line: Line,
  others: readonly Line[],
): readonly Line[] {
  const own = soundsWithoutPoliteWord(line);
  const seen = new Set<string>();
  return others
    .filter(
      (other) =>
        isPolite(line) === isPolite(other) &&
        Math.abs(own.length - soundsWithoutPoliteWord(other).length) <= mostSyllablesApart &&
        !saysTheSame(line, other),
    )
    .map((other) => ({
      other,
      sharesOnlyPoliteWord: !own.some((sound) => soundsWithoutPoliteWord(other).includes(sound)),
      distance: editDistance(lettersWithoutTones(line), lettersWithoutTones(other)),
    }))
    .toSorted(
      (one, two) =>
        Number(one.sharesOnlyPoliteWord) - Number(two.sharesOnlyPoliteWord) ||
        one.distance - two.distance,
    )
    .flatMap(({ other }) => {
      const { meaning, spoken } = other;
      if (seen.has(meaning) || seen.has(spoken.thai)) return [];
      seen.add(meaning).add(spoken.thai);
      return [other];
    })
    .slice(0, mostNearLines);
}

const mostSyllablesApart = 2;

const mostNearLines = 6;

function isPolite({ spoken }: HeardLine): boolean {
  return spoken.particle !== undefined;
}

function soundsWithoutPoliteWord({ spoken }: HeardLine): readonly string[] {
  return soundsOf(spoken).sounds;
}

function lettersWithoutTones({ spoken }: HeardLine): readonly string[] {
  return soundsOf(spoken).letters;
}

interface Sounds {
  readonly sounds: readonly string[];
  /** Its letters without the marks of the tones. */
  readonly letters: readonly string[];
}

const known = new WeakMap<WordedLine, Sounds>();

function soundsOf(spoken: WordedLine): Sounds {
  const before = known.get(spoken);
  if (before !== undefined) return before;
  const now = readSounds(spoken);
  known.set(spoken, now);
  return now;
}

function readSounds(spoken: WordedLine): Sounds {
  const sounds = lineWords(spoken)
    .filter(({ isParticle }) => !isParticle)
    .flatMap(({ syllables }) => syllables.map(({ soundSpelling }) => soundSpelling));
  return {
    sounds,
    letters: [
      ...sounds
        .join(" ")
        .normalize("NFD")
        .replaceAll(/\p{Mn}/gu, ""),
    ],
  };
}

function editDistance(from: readonly string[], to: readonly string[]): number {
  const row = Array.from({ length: to.length + 1 }, (_, index) => index);
  for (const [index, letter] of from.entries()) {
    let last = index + 1;
    let before = index;
    row[0] = last;
    for (let place = 0; place < to.length; place += 1) {
      const above = row[place + 1] ?? 0;
      last = Math.min(before + (letter === to[place] ? 0 : 1), above + 1, last + 1);
      before = above;
      row[place + 1] = last;
    }
  }
  return row.at(-1) ?? 0;
}

function saysTheSame(line: HeardLine, other: HeardLine): boolean {
  const [own, others] = [tellingWords(line), tellingWords(other)];
  const otherMeansNothingAlone = others.length === 0;
  return (
    holdsAll(soundsWithoutPoliteWord(line), soundsWithoutPoliteWord(other)) ||
    otherMeansNothingAlone ||
    (own.length > 0 && holdsAll(own, others))
  );
}

function holdsAll(one: readonly string[], two: readonly string[]): boolean {
  const [longer, shorter] = one.length < two.length ? [two, one] : [one, two];
  return shorter.every((word) => longer.includes(word));
}

const tellingByMeaning = new Map<string, readonly string[]>();

function tellingWords({ meaning }: HeardLine): readonly string[] {
  const before = tellingByMeaning.get(meaning);
  if (before !== undefined) return before;
  const words = meaning.toLowerCase().match(/[a-z0-9]+(?:['’][a-z]+)?/g) ?? [];
  const telling = words.filter((word) => !wordsThatTellNothing.has(word));
  tellingByMeaning.set(meaning, telling);
  return telling;
}

const wordsThatTellNothing = new Set(
  "a an the i i'm me we it it's is do so very really please yes no too neither".split(" "),
);
