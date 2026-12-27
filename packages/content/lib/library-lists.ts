import * as z from "zod/mini";
import { hasPreviewClip, isVoiced, spoken, type SpokenCard } from "./library-index.ts";
import { saysWords } from "./line-words.ts";
import {
  dishSchema,
  packWordSetSchema,
  reviewStatuses,
  voices,
  type PackWordSet,
  type StudioPack,
  type WordCard,
} from "./schema.ts";

const id = z.string().check(z.minLength(1));
const status = z.enum(reviewStatuses);

/** The letters of Sound Spelling that a beginner cannot guess, in the order the intro shows them. */
export const specialLetters = ["ʉ", "ɛ", "ɔ", "ə"] as const;

export type SpecialLetter = (typeof specialLetters)[number];

const listedSetSchema = z.strictObject({
  id,
  note: packWordSetSchema.shape.note,
  /** A word with sound that the phrase says as it is, best one that its English has too. */
  saidWordId: z.optional(id),
  /** Whether a word is Preview Audio, which its screen says. */
  hasPreviewAudio: z.boolean(),
  /** The letters of its Sound Spelling that English does not have. */
  specialLetters: z.array(z.enum(specialLetters)),
  /** Its words with a clip in both voices, in the order they are said. */
  words: z.array(z.strictObject({ id, status, meaning: z.string().check(z.minLength(1)) })),
});

const libraryListsSchema = z.strictObject({
  wordSets: z.array(listedSetSchema),
  /** The English of each dish, so that a search finds it without its pack. */
  dishes: z.array(
    z.extend(
      z.pick(dishSchema, { slug: true, status: true, name: true, kind: true, description: true }),
      { packId: id },
    ),
  ),
});

/** What only the search and the page of a Word Set need: the words of every set and the names of the dishes. */
export type StoredLists = z.infer<typeof libraryListsSchema>;

export function parseLibraryLists(input: unknown): StoredLists {
  return libraryListsSchema.parse(input);
}

/**
 * Takes the words of the Word Sets and the names of the dishes out of `packs`. They have a file of their own,
 * `src/content/lists.json`, because they grow with every set and dish and Home needs none of them.
 */
export function listsOf(packs: readonly StudioPack[]): StoredLists {
  const said = new Map(packs.flatMap(({ words, phrases }) => [...words, ...phrases].map(spoken)));
  return {
    wordSets: packs.flatMap(({ id: setId, wordSet, words }) =>
      wordSet === undefined ? [] : [{ id: setId, ...listedSet(wordSet, words, said) }],
    ),
    dishes: packs.flatMap(({ id: packId, dishes }) =>
      dishes.map(({ slug, status: review, name, kind, description }) => ({
        packId,
        slug,
        status: review,
        name,
        kind,
        description,
      })),
    ),
  };
}

function listedSet(
  { note, endsOn }: PackWordSet,
  words: readonly WordCard[],
  said: ReadonlyMap<string, SpokenCard>,
): Omit<StoredLists["wordSets"][number], "id"> {
  const phrase = said.get(endsOn);
  const voiced = words.filter(isVoiced);
  const inPhrase = voiced.filter(
    ({ lines }) =>
      phrase !== undefined && voices.every((voice) => saysWords(phrase.lines[voice], lines[voice])),
  );
  const saidWord =
    inPhrase.find(({ meaning }) => plain(phrase?.meaning ?? "").includes(plain(meaning))) ??
    inPhrase[0];
  return {
    ...(note === undefined ? {} : { note }),
    ...(saidWord === undefined ? {} : { saidWordId: saidWord.id }),
    hasPreviewAudio: hasPreviewClip(voiced),
    specialLetters: specialLetters.filter((letter) =>
      voiced.some(({ lines }) =>
        voices.some((voice) =>
          lines[voice].syllables.some(({ soundSpelling }) => soundSpelling.includes(letter)),
        ),
      ),
    ),
    words: voiced.map((word) => ({ id: word.id, status: word.status, meaning: word.meaning })),
  };
}

function plain(english: string): string {
  return ` ${
    english
      .toLowerCase()
      .match(/[a-z0-9’'-]+/g)
      ?.join(" ") ?? ""
  } `;
}
