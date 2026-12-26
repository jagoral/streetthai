import type { ContentCatalog, Syllable, Voice, WordCard } from "@streetthai/content";

/** A recorded word in one voice, with the time of each syllable. */
export interface Spoken {
  readonly id: WordId;
  readonly meaning: string;
  readonly url: string;
  readonly syllables: readonly SpokenSyllable[];
}

export interface SpokenSyllable {
  readonly spelling: string;
  readonly tone: Syllable["tone"];
  readonly joinsNext: boolean;
  readonly from: number;
  readonly to: number;
}

/** Every word of the street in one voice. */
export type SpokenLibrary = ReadonlyMap<WordId, Spoken>;

/** The things in the street that can be touched. */
export type ToyId = keyof typeof toyWords;

/** The words that change a thing. */
export type Quality = keyof typeof qualityWords;

export type WordId = ToyId | Quality;

export type Animal = "cat" | "dog" | "elephant";

/** Two words with opposite meanings. The second undoes the first. */
export const opposites = [
  ["big", "small"],
  ["long", "short"],
  ["light", "heavy"],
  ["fast", "slow"],
] as const satisfies readonly (readonly [Quality, Quality])[];

/** Finds the words in the library, in both voices. `undefined` while one is missing or has no clip. */
export async function loadSpokenLibraries(
  content: Pick<ContentCatalog, "loadWordSet">,
): Promise<Readonly<Record<Voice, SpokenLibrary>> | undefined> {
  const sets = [...new Set(Object.values(sources).map(({ set }) => set))];
  const cards = (await Promise.all(sets.map((set) => content.loadWordSet(set)))).flatMap(
    (words) => words ?? [],
  );
  const [male, female] = [libraryOf(cards, "male"), libraryOf(cards, "female")];
  return male === undefined || female === undefined ? undefined : { male, female };
}

/** The word of a thing or a quality. Every library has all of them. */
export function spokenWord(library: SpokenLibrary, id: WordId): Spoken {
  const spoken = library.get(id);
  if (spoken === undefined) throw new MissingWordError(id);
  return spoken;
}

export class MissingWordError extends Error {
  constructor(id: WordId) {
    super(`The library of the street has no word "${id}".`);
    this.name = "MissingWordError";
  }
}

interface WordSource {
  readonly set: string;
  readonly id: string;
  /** In place of the meaning in the library, where that one is long. */
  readonly meaning?: string;
}

const toyWords = {
  cat: { set: "animals", id: "word-cat" },
  dog: { set: "animals", id: "word-dog" },
  elephant: { set: "animals", id: "word-elephant" },
  sun: { set: "weather-and-nature", id: "word-sun" },
  tree: { set: "weather-and-nature", id: "word-tree" },
  shirt: { set: "clothes", id: "word-shirt" },
  chair: { set: "in-your-room", id: "word-chair" },
  tuktuk: { set: "transport-words", id: "word-tuk-tuk" },
  mango: { set: "fruits", id: "word-mango" },
  banana: { set: "fruits", id: "word-banana" },
} as const satisfies Readonly<Record<string, WordSource>>;

const describing = "size-weight-age-speed";

const qualityWords = {
  big: { set: describing, id: "word-big" },
  small: { set: describing, id: "word-small" },
  long: { set: describing, id: "word-long-length" },
  short: { set: describing, id: "word-short-length", meaning: "short" },
  light: { set: describing, id: "word-light-weight", meaning: "not heavy" },
  heavy: { set: describing, id: "word-heavy" },
  fast: { set: describing, id: "word-fast" },
  slow: { set: describing, id: "word-slow" },
} as const satisfies Readonly<Record<string, WordSource>>;

const sources: Readonly<Record<WordId, WordSource>> = { ...toyWords, ...qualityWords };

const wordIds = [
  "cat",
  "dog",
  "elephant",
  "sun",
  "tree",
  "shirt",
  "chair",
  "tuktuk",
  "mango",
  "banana",
  ...opposites.flat(),
] as const satisfies readonly WordId[];

function libraryOf(cards: readonly WordCard[], voice: Voice): SpokenLibrary | undefined {
  const words = wordIds.flatMap((id) => {
    const card = cards.find((one) => one.id === sources[id].id);
    const spoken = card === undefined ? undefined : spokenOf(id, card, voice);
    return spoken === undefined ? [] : [spoken];
  });
  return words.length === wordIds.length
    ? new Map(words.map((spoken) => [spoken.id, spoken]))
    : undefined;
}

function spokenOf(id: WordId, card: WordCard, voice: Voice): Spoken | undefined {
  const line = card.lines[voice];
  const { url, timing } = line.clip ?? {};
  if (!url || timing === undefined) return undefined;
  const syllables = line.syllables.flatMap(({ soundSpelling, tone, joinsNext }, index) => {
    const [from, to] = [timing.starts[index], timing.ends[index]];
    if (from === undefined || to === undefined) return [];
    return [{ spelling: soundSpelling, tone, joinsNext, from, to }];
  });
  return syllables.length === line.syllables.length && syllables.length > 0
    ? { id, meaning: sources[id].meaning ?? card.meaning, url, syllables }
    : undefined;
}
