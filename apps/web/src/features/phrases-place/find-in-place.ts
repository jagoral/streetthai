import type { BuildUpSummary, ReplyMeanings, WordSetSummary } from "@streetthai/content";
import type { PhrasePlaceId } from "@streetthai/content/phrase-places";
import type { Found, FoundPhrase } from "../words/find-words.ts";
import { matchText } from "../words/matching.ts";
import type { Practice } from "./practices.ts";

/** What the search of Phrases looks through besides the library itself. */
export interface OwnSearch {
  /** The lines that are taught or learned, with their English as far as it is known. */
  readonly own: readonly { readonly id: string; readonly meaning: string }[];
  readonly practices: readonly Practice[];
  readonly buildUps: readonly BuildUpSummary[];
  readonly replies: ReplyMeanings;
  /** Whether a phrase opens without the Thailand Pass, or with the one that the Learner has. */
  readonly isOpen: (id: string) => boolean;
}

/** What was found. An empty group is not shown. */
export interface FoundInPlace {
  /** The ids of the own lines. They stand in no other group. */
  readonly yours: readonly string[];
  /** Those that open first. */
  readonly phrases: readonly FoundPhrase[];
  /** What somebody else may say. Those that play come first. */
  readonly replies: readonly FoundReply[];
  readonly practices: readonly Practice[];
  readonly buildUps: readonly BuildUpSummary[];
  readonly words: Found["words"];
  readonly sets: readonly WordSetSummary[];
  /** All that the search of the library has found, also what stands in the groups above. */
  readonly library: Found;
}

export interface FoundReply {
  /** The id of the line, such as `not-spicy#1`. */
  readonly id: string;
  readonly phraseId: string;
  readonly meaning: string;
  /** Whether the phrase that it answers opens, and the reply with it. */
  readonly isOpen: boolean;
}

/** Adds to what the library has for `text` the own lines, the replies and the practice. */
export function findInPlace(found: Found, text: string, search: OwnSearch): FoundInPlace {
  const matching = matchText(text);
  const fits = (english: string, extra?: readonly string[]) =>
    matching?.fits(english, extra) === true;
  const inLibrary = new Set([
    ...found.phrases.map(({ phrase }) => phrase.id),
    ...found.words.map(({ word }) => word.id),
  ]);
  const yours = search.own
    .filter(({ id, meaning }) => inLibrary.has(id) || fits(meaning))
    .map(({ id }) => id);
  const isOwn = new Set(yours);
  const others = found.phrases.filter(({ phrase }) => !isOwn.has(phrase.id));
  const replies = Object.entries(search.replies).flatMap(([phraseId, meanings]) =>
    meanings.flatMap((meaning, place) => {
      const id = `${phraseId}#${place + 1}`;
      if (!fits(meaning) || isOwn.has(id)) return [];
      return [{ id, phraseId, meaning, isOpen: search.isOpen(phraseId) }];
    }),
  );
  return {
    yours,
    phrases: [
      ...others.filter(({ phrase }) => search.isOpen(phrase.id)),
      ...others.filter(({ phrase }) => !search.isOpen(phrase.id)),
    ],
    replies: replies.toSorted((one, other) => Number(other.isOpen) - Number(one.isOpen)),
    practices: search.practices.filter(({ title, foundBy }) => fits(title, foundBy)),
    buildUps: search.buildUps.filter(({ meaning }) => fits(meaning)),
    words: found.words.filter(({ word }) => !isOwn.has(word.id)),
    sets: found.sets,
    library: found,
  };
}

export function hasNothing({ library, ...own }: FoundInPlace): boolean {
  const groups = [own.yours, own.phrases, own.replies, own.practices, own.buildUps, own.words];
  const { dishes, leadsToFood, leadsToSounds, taste, topics } = library;
  return (
    [...groups, own.sets, dishes, topics].every((group) => group.length === 0) &&
    !leadsToFood &&
    !leadsToSounds &&
    taste === undefined
  );
}

/** How many things were found, for a screen reader. */
export function countFoundInPlace({ library, ...own }: FoundInPlace): string {
  const { dishes, leadsToFood, leadsToSounds, taste, topics } = library;
  const practices = own.practices.length + own.buildUps.length;
  return [
    ...count(own.yours.length, "line of yours", "lines of yours"),
    ...count(own.phrases.length, "phrase"),
    ...count(dishes.length + Number(leadsToFood) + Number(taste !== undefined), "dish", "dishes"),
    ...count(own.replies.length, "answer"),
    ...count(practices, "exercise"),
    ...count(topics.length, "topic"),
    ...count(own.sets.length, "set"),
    ...count(own.words.length, "word"),
    ...(leadsToSounds ? ["how to read the sounds"] : []),
  ].join(", ");
}

/** A word that finds something, and the place that fits, for a text that finds nothing. */
export interface Suggestion {
  readonly word: string;
  readonly place: PhrasePlaceId;
}

export function suggestionFor(text: string): Suggestion | undefined {
  const typed = text.toLowerCase().trim();
  if (typed.length < shortestWord) return undefined;
  return suggestions.find(({ insteadOf }) =>
    insteadOf.some((word) => word.startsWith(typed) || typed === `${word}s`),
  );
}

/** What people look for first. Each of them finds something. */
export const oftenLookedFor = [
  "bill",
  "toilet",
  "spicy",
  "price",
  "taxi",
  "sorry",
  "doctor",
  "thank you",
] as const;

const shortestWord = 3;

const suggestions: readonly (Suggestion & { readonly insteadOf: readonly string[] })[] = [
  {
    word: "doctor",
    place: "help",
    insteadOf: [
      "dentist",
      "toothache",
      "tooth",
      "clinic",
      "nurse",
      "surgery",
      "surgeon",
      "emergency",
      "injury",
      "injured",
      "blood",
      "bleeding",
      "accident",
    ],
  },
  {
    word: "police",
    place: "help",
    insteadOf: ["thief", "thieves", "theft", "stolen", "stealing", "robbed", "robbery", "crime"],
  },
  {
    word: "taxi",
    place: "around",
    insteadOf: ["uber", "grab", "cab", "ride", "tuk tuk", "tuk-tuk", "tuktuk", "songthaew"],
  },
  {
    word: "hotel",
    place: "room",
    insteadOf: ["hostel", "resort", "airbnb", "guesthouse", "guest house", "lobby"],
  },
  {
    word: "price",
    place: "buy",
    insteadOf: ["bargain", "haggle", "haggling", "souvenir", "mall", "receipt"],
  },
];

function count(number: number, one: string, many = `${one}s`): readonly string[] {
  return number === 0 ? [] : [`${number} ${number === 1 ? one : many}`];
}
