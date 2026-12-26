import type { ContentCatalog, PhraseCard, Syllable, Voice, WordCard } from "@streetthai/content";

/** A recorded word or sentence in one voice, with the time of each syllable. */
export interface Spoken {
  readonly id: SpokenId;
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
export type SpokenLibrary = ReadonlyMap<SpokenId, Spoken>;

/** The things in the street that can be touched. */
export type ToyId = keyof typeof toyWords;

/** The words that change a thing. */
export type Quality = keyof typeof qualityWords;

export type WordId = ToyId | Quality;

/** The sentences that somebody in the street says. */
export type LineId = (typeof lineIds)[number];

export type SpokenId = WordId | LineId;

export type Animal = "cat" | "dog" | "elephant";

/** Two words with opposite meanings. The second undoes the first. */
export const opposites = [
  ["big", "small"],
  ["long", "short"],
  ["light", "heavy"],
  ["fast", "slow"],
] as const satisfies readonly (readonly [Quality, Quality])[];

/**
 * How a thing and a word go together, after two Thai readers. "pair": both find the two words in a row natural.
 * "alone": in a row they sound clipped, so only the word itself is said, as people do who point at something.
 * "never": another Thai word belongs there, so the thing shakes its head and nothing is said.
 */
export type PairKind = "pair" | "alone" | "never";

export function pairKind(toy: ToyId, quality: Quality): PairKind {
  if (wrongWords[toy]?.includes(quality)) return "never";
  return naturalPairs[toy]?.includes(quality) ? "pair" : "alone";
}

const naturalPairs: Readonly<Partial<Record<ToyId, readonly Quality[]>>> = {
  dog: ["big", "small"],
  elephant: ["big", "small"],
  tree: ["big", "small"],
  shirt: ["big", "small", "light", "heavy"],
  chair: ["big", "small", "light", "heavy"],
  tuktuk: ["big", "small"],
};

const wrongWords: Readonly<Partial<Record<ToyId, readonly Quality[]>>> = {
  cat: ["short"],
  dog: ["short"],
  elephant: ["short"],
  sun: ["long", "short"],
  tree: ["long", "short"],
  chair: ["short"],
  mango: ["short"],
};

/** Finds the words in the library, in both voices. `undefined` while one is missing or has no clip. */
export async function loadSpokenLibraries(
  content: Pick<ContentCatalog, "loadWordSet" | "getPhrase">,
): Promise<Readonly<Record<Voice, SpokenLibrary>> | undefined> {
  const sets = [...new Set(Object.values(sources).map(({ set }) => set))];
  const [words, lines] = await Promise.all([
    Promise.all(sets.map((set) => content.loadWordSet(set))),
    Promise.all(lineIds.map((id) => content.getPhrase(id))),
  ]);
  const cards = [
    ...words.flatMap((cardsOfSet) => cardsOfSet ?? []),
    ...lines.flatMap((phrase) => (phrase === undefined ? [] : [phrase])),
  ];
  const [male, female] = [libraryOf(cards, "male"), libraryOf(cards, "female")];
  return male === undefined || female === undefined ? undefined : { male, female };
}

/** The word of a thing or a quality. Every library has all of them. */
export function spokenWord(library: SpokenLibrary, id: SpokenId): Spoken {
  const spoken = library.get(id);
  if (spoken === undefined) throw new MissingWordError(id);
  return spoken;
}

export class MissingWordError extends Error {
  constructor(id: SpokenId) {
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

type SpokenCard = Pick<WordCard | PhraseCard, "id" | "meaning" | "lines">;

const lineIds = [
  "so-hot-today",
  "nice-and-cool",
  "drive-slower",
  "thank-you",
  "get-past",
  "thank-you-so-much",
  "not-yet-hungry",
  "so-full",
  "have-a-bigger-one",
  "thats-right",
  "help-me",
] as const;

const shortMeanings: ReadonlyMap<SpokenId, string> = new Map(
  wordIds.flatMap((id) => {
    const { meaning } = sources[id];
    return meaning === undefined ? [] : [[id, meaning] as const];
  }),
);

function libraryOf(cards: readonly SpokenCard[], voice: Voice): SpokenLibrary | undefined {
  const wanted = [
    ...wordIds.map((id) => ({ id, card: sources[id].id })),
    ...lineIds.map((id) => ({ id, card: id })),
  ];
  const words = wanted.flatMap(({ id, card: cardId }) => {
    const card = cards.find((one) => one.id === cardId);
    const spoken = card === undefined ? undefined : spokenOf(id, card, voice);
    return spoken === undefined ? [] : [spoken];
  });
  return words.length === wanted.length
    ? new Map(words.map((spoken) => [spoken.id, spoken]))
    : undefined;
}

function spokenOf(id: SpokenId, card: SpokenCard, voice: Voice): Spoken | undefined {
  const line = card.lines[voice];
  const { url, timing } = line.clip ?? {};
  if (!url || timing === undefined) return undefined;
  const syllables = line.syllables.flatMap(({ soundSpelling, tone, joinsNext }, index) => {
    const [from, to] = [timing.starts[index], timing.ends[index]];
    if (from === undefined || to === undefined) return [];
    return [{ spelling: soundSpelling, tone, joinsNext, from, to }];
  });
  return syllables.length === line.syllables.length && syllables.length > 0
    ? { id, meaning: shortMeanings.get(id) ?? card.meaning, url, syllables }
    : undefined;
}
