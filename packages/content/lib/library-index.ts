import { z } from "zod";
import {
  mostReplies,
  packTopicSchema,
  reviewStatuses,
  spotCheckSchema,
  syllableSchema,
  voices,
  type StudioPack,
  type Syllable,
} from "./schema.ts";

const id = z.string().min(1);
const status = z.enum(reviewStatuses);

/** One stroke of a tone, without what is said. */
const strokeSchema = syllableSchema.pick({ tone: true, joinsNext: true });

const indexedPhraseSchema = z.strictObject({
  id,
  status,
  meaning: z.string().min(1),
  /** The tone of the first syllable, so a path of phrases is drawn without a pack. */
  tones: z.record(z.enum(voices), syllableSchema.shape.tone),
  replies: z.number().int().min(0).max(mostReplies),
  cue: z.string().min(1).optional(),
});

const indexedPackSchema = z.strictObject({
  id,
  automatedChecksPassed: z.boolean(),
  spotCheck: spotCheckSchema.nullable(),
  isWhole: z.boolean(),
  topic: packTopicSchema
    .extend({
      /** The strokes of the best-known phrase, so a list of Topics loads no pack. */
      strokes: z.record(z.enum(voices), z.array(strokeSchema)),
      /** Whether a line of the Topic is Preview Audio, which its screens say. */
      hasPreviewAudio: z.boolean(),
    })
    .optional(),
  phrases: z.array(indexedPhraseSchema),
  words: z.array(z.strictObject({ id, status })),
  prices: z.array(z.strictObject({ id, status })),
  dishes: z.array(z.strictObject({ slug: id, status })),
});

const libraryIndexSchema = z.array(indexedPackSchema);

export type Stroke = z.infer<typeof strokeSchema>;

export type IndexedPack = z.infer<typeof indexedPackSchema>;

/** What the app knows about every pack without loading one, in the order of the library map. */
export type LibraryIndex = readonly IndexedPack[];

export function parseLibraryIndex(input: unknown): LibraryIndex {
  return libraryIndexSchema.parse(input);
}

/** Makes the index of `packs`. The pipeline writes it to `src/content/index.json`. */
export function indexOf(packs: readonly StudioPack[]): LibraryIndex {
  return packs.map(({ topic, phrases, words, prices, dishes, buildUps: _buildUps, ...pack }) => {
    const best = phrases.find((card) => card.id === topic?.bestKnown);
    return {
      ...pack,
      ...(topic === undefined || best === undefined
        ? {}
        : {
            topic: {
              ...topic,
              strokes: {
                male: strokesOf(best.lines.male.syllables),
                female: strokesOf(best.lines.female.syllables),
              },
              hasPreviewAudio: phrases.some(({ lines }) =>
                voices.some((voice) => lines[voice].clip?.source === "preview"),
              ),
            },
          }),
      phrases: phrases.map((card) => ({
        id: card.id,
        status: card.status,
        meaning: card.meaning,
        tones: {
          male: firstTone(card.lines.male.syllables),
          female: firstTone(card.lines.female.syllables),
        },
        replies: card.replyVariants.length,
        ...(card.cue === undefined ? {} : { cue: card.cue }),
      })),
      words: words.map((word) => ({ id: word.id, status: word.status })),
      prices: prices.map((price) => ({ id: price.id, status: price.status })),
      dishes: dishes.map((dish) => ({ slug: dish.slug, status: dish.status })),
    };
  });
}

function firstTone([first]: readonly Syllable[]): Syllable["tone"] {
  return first?.tone ?? "mid";
}

function strokesOf(syllables: readonly Syllable[]): Stroke[] {
  return syllables.map(({ tone, joinsNext }) => ({ tone, joinsNext }));
}
