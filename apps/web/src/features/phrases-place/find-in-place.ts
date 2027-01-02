import type { BuildUpSummary, WordSetSummary } from "@streetthai/content";
import type { ReplyMeanings } from "@streetthai/content/replies";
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
  /** The English of the replies, by the phrase that they answer. */
  readonly replies: ReplyMeanings;
  /** Whether a phrase opens without the Thailand Pass, or with the one that the Learner has. */
  readonly isOpen: (id: string) => boolean;
}

/** What was found, in the order of the page. An empty group is not shown. */
export interface FoundInPlace {
  /** The ids of the own lines. They stand in no other group. */
  readonly yours: readonly string[];
  /** Those that open first. */
  readonly phrases: readonly FoundPhrase[];
  readonly answers: readonly FoundAnswer[];
  readonly practices: readonly Practice[];
  readonly buildUps: readonly BuildUpSummary[];
  readonly words: Found["words"];
  readonly sets: readonly WordSetSummary[];
  /** Everything else as the search of the library says it. */
  readonly library: Found;
}

export interface FoundAnswer {
  /** The id of the line, such as `not-spicy#1`. */
  readonly id: string;
  readonly phraseId: string;
  readonly meaning: string;
}

/** Adds to what the library has for `text` the own lines, the answers that somebody may hear, and the practice. */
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
  return {
    yours,
    phrases: [
      ...others.filter(({ phrase }) => search.isOpen(phrase.id)),
      ...others.filter(({ phrase }) => !search.isOpen(phrase.id)),
    ],
    answers: Object.entries(search.replies).flatMap(([phraseId, meanings]) =>
      meanings.flatMap((meaning, place) =>
        fits(meaning) && search.isOpen(phraseId)
          ? [{ id: `${phraseId}#${place + 1}`, phraseId, meaning }]
          : [],
      ),
    ),
    practices: search.practices.filter(({ title, foundBy }) => fits(title, foundBy)),
    buildUps: search.buildUps.filter(({ meaning }) => fits(meaning)),
    words: found.words.filter(({ word }) => !isOwn.has(word.id)),
    sets: found.sets,
    library: found,
  };
}

/** Whether no group has anything. */
export function hasNothing({ library, ...own }: FoundInPlace): boolean {
  const groups = [own.yours, own.phrases, own.answers, own.practices, own.buildUps, own.words];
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
    ...count(own.answers.length, "answer"),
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
  return suggestions.find(({ starts }) => starts.some((start) => typed.startsWith(start)));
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

const suggestions: readonly (Suggestion & { readonly starts: readonly string[] })[] = [
  {
    word: "doctor",
    place: "help",
    starts: ["dent", "tooth", "clinic", "nurse", "surg", "emergen", "injur", "blood", "accident"],
  },
  { word: "police", place: "help", starts: ["thief", "theft", "stol", "steal", "rob", "crime"] },
  { word: "taxi", place: "around", starts: ["uber", "grab", "cab", "ride", "tuk", "songt"] },
  { word: "hotel", place: "room", starts: ["hostel", "resort", "airbnb", "guesthouse", "lobby"] },
  { word: "price", place: "buy", starts: ["bargain", "haggl", "souvenir", "mall", "receipt"] },
];

function count(number: number, one: string, many = `${one}s`): readonly string[] {
  return number === 0 ? [] : [`${number} ${number === 1 ? one : many}`];
}
