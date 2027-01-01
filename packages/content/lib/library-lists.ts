import * as z from "zod/mini";
import { isVoiced, type SpokenCard } from "./library-index.ts";
import { hasPreviewClip, spokenCards } from "./make-index.ts";
import { saysWords } from "./line-words.ts";
import {
  dishSchema,
  hasBothVoices,
  packWordSetSchema,
  reviewStatuses,
  voices,
  type PackWord,
  type PackWordSet,
  type StudioPack,
} from "./schema.ts";

const id = z.string().check(z.minLength(1));
const status = z.enum(reviewStatuses);

const listedSetSchema = z.strictObject({
  id,
  note: packWordSetSchema.shape.note,
  /** A word with sound that the phrase says as it is, best one that its English has too. */
  saidWordId: z.optional(id),
  /** Whether a word is Preview Audio, which its screen says. */
  hasPreviewAudio: z.boolean(),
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
  const said = spokenCards(packs);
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
  words: readonly PackWord[],
  said: ReadonlyMap<string, SpokenCard>,
): Omit<StoredLists["wordSets"][number], "id"> {
  const phrase = said.get(endsOn);
  const voiced = words.filter(hasBothVoices).filter(isVoiced);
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
