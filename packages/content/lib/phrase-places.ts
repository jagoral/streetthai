import {
  helperPhrases,
  phrasePlaces,
  placesOfLooseLines,
  type PhrasePlace,
  type PhrasePlaceId,
} from "./data/phrase-places.ts";
import type { PhraseSummary, WholeWordSet } from "./loader.ts";

/** What `placeFinder` looks through. Without the Word Sets the words of them have no place yet. */
export interface PlacedLibrary {
  readonly phrases: readonly Pick<PhraseSummary, "id" | "topicId">[];
  readonly wordSets: readonly Pick<WholeWordSet, "id" | "words">[];
}

export function phrasePlace(id: PhrasePlaceId): PhrasePlace {
  const place = phrasePlaces.find((one) => one.id === id);
  if (place === undefined) throw new UnknownPlaceError(id);
  return place;
}

/**
 * Finds the one place where a line has its home, by its id: a phrase, a reply such as `eaten-yet#2`, a word, a dish
 * and its order, a price, or a line of a Core Word. Nothing for a line that the library does not know.
 */
export function placeFinder({
  phrases,
  wordSets,
}: PlacedLibrary): (id: string) => PhrasePlaceId | undefined {
  const topicOf = new Map(phrases.map(({ id, topicId }) => [id, topicId]));
  const setOf = new Map(
    wordSets.flatMap((set) => set.words.map((word) => [word.id, set.id] as const)),
  );
  return (line) => {
    const id = line.replace(/#\d+$/, "");
    const topic = topicOf.get(id);
    if (topic !== undefined) return placeOfFreePhrase.get(id) ?? placeOfTopic.get(topic);
    const set = setOf.get(id);
    if (set !== undefined) return placeOfSet.get(set);
    return placeOfLooseLine.get(id) ?? placesByKind.find(([kind]) => id.startsWith(kind))?.[1];
  };
}

/** Thrown for a place that Phrases does not have. */
export class UnknownPlaceError extends Error {
  constructor(id: string) {
    super(`Phrases has no place ${id}.`);
    this.name = "UnknownPlaceError";
  }
}

const homesOfHelpers: ReadonlyMap<string, PhrasePlaceId> = new Map(
  helperPhrases.map((id) => [id, id === "how-much" ? "buy" : "first"]),
);

const placeOfFreePhrase: ReadonlyMap<string, PhrasePlaceId> = new Map([
  ...phrasePlaces.flatMap(({ id, groups }) =>
    groups.flatMap(({ phrases }) => phrases.map((phrase) => [phrase, id] as const)),
  ),
  ...homesOfHelpers,
]);

const placeOfTopic: ReadonlyMap<string, PhrasePlaceId> = new Map(
  phrasePlaces.flatMap(({ id, topics }) => topics.map((topic) => [topic, id] as const)),
);

const placeOfSet: ReadonlyMap<string, PhrasePlaceId> = new Map(
  phrasePlaces.flatMap(({ id, wordSets }) => wordSets.map((set) => [set, id] as const)),
);

const placeOfLooseLine: ReadonlyMap<string, PhrasePlaceId> = new Map(
  Object.entries(placesOfLooseLines),
);

/** The lines that are in no Topic and no Word Set, by the start of their ids. */
const placesByKind: readonly (readonly [start: string, place: PhrasePlaceId])[] = [
  ["core-", "people"],
  ["dish-", "eat"],
  ["order-", "eat"],
  ["baht-", "buy"],
  ["hobby-", "people"],
  ["from-", "people"],
  ["word-", "words"],
];
