import * as z from "zod/mini";
import {
  buildUpSchema,
  mostReplies,
  packTopicSchema,
  packWordSetSchema,
  reviewStatuses,
  spotCheckSchema,
  syllableSchema,
  voices,
  type BuildUpStep,
  type Voice,
  type WordLine,
} from "./schema.ts";

const id = z.string().check(z.minLength(1));
const status = z.enum(reviewStatuses);

/** One stroke of a tone, without what is said. */
const strokeSchema = z.pick(syllableSchema, { tone: true, joinsNext: true });

const indexedPhraseSchema = z.strictObject({
  id,
  status,
  meaning: z.string().check(z.minLength(1)),
  /** The tone of the first syllable, so a path of phrases is drawn without a pack. */
  tones: z.record(z.enum(voices), syllableSchema.shape.tone),
  replies: z.int().check(z.minimum(0), z.maximum(mostReplies)),
  cue: z.optional(z.string().check(z.minLength(1))),
});

const indexedBuildUpSchema = z.extend(buildUpSchema, {
  /** What its first step means, which names the Build-up. */
  meaning: z.string().check(z.minLength(1)),
  /** The tone of the first new word of each step, so its strokes are drawn without a pack. */
  tones: z.record(z.enum(voices), z.array(syllableSchema.shape.tone)),
});

const countedSchema = z.strictObject({ status });

const indexedPackSchema = z.strictObject({
  id,
  automatedChecksPassed: z.boolean(),
  spotCheck: z.nullable(spotCheckSchema),
  isWhole: z.boolean(),
  topic: z.optional(
    z.extend(z.omit(packTopicSchema, { goodToKnow: true, cues: true }), {
      /** The strokes of the best-known phrase, so a list of Topics loads no pack. */
      strokes: z.record(z.enum(voices), z.array(strokeSchema)),
      /** Whether a line of the Topic is Preview Audio, which its screens say. */
      hasPreviewAudio: z.boolean(),
    }),
  ),
  /** The words and the note of a Word Set are in `lists.json`. */
  wordSet: z.optional(
    z.extend(z.omit(packWordSetSchema, { note: true }), {
      /** The review of each word with a clip in both voices, so a list counts them without the words. */
      voiced: z.array(status),
    }),
  ),
  phrases: z.array(indexedPhraseSchema),
  /**
   * `isVoiced` says that both voices have a clip of the word. Only the words of a Topic and of the Sound
   * Spelling intro are here, and those that a Build-up says. The words of a Word Set are in `lists.json`, and
   * others, such as the short orders of a dish, load with their pack.
   */
  words: z.array(
    z.strictObject({
      id,
      status,
      meaning: z.string().check(z.minLength(1)),
      isVoiced: z.boolean(),
    }),
  ),
  /** One entry for each price and each dish, which a list only counts. */
  prices: z.array(countedSchema),
  dishes: z.array(countedSchema),
  /** Whether both voices have a clip of every line that the first conversation needs. */
  holdsFirstConversation: z.optional(z.literal(true)),
  /** The packs with the lines of the talk at the drinks stall, when both voices have a clip of each. */
  stallTalkPacks: z.optional(z.array(id)),
  /** Only those whose every step is published with a clip in both voices. */
  buildUps: z.array(indexedBuildUpSchema),
});

const libraryIndexSchema = z.array(indexedPackSchema);

export type Stroke = z.infer<typeof strokeSchema>;

export type IndexedPack = z.infer<typeof indexedPackSchema>;

/** What the app knows about every pack without loading one, in the order of the library map. */
export type LibraryIndex = readonly IndexedPack[];

export function parseLibraryIndex(input: unknown): LibraryIndex {
  return libraryIndexSchema.parse(input);
}

/** A card that both voices say. */
export interface SpokenCard {
  readonly id: string;
  readonly meaning: string;
  readonly lines: Readonly<Record<Voice, WordLine>>;
}

/** The id of the card that a step says. */
export function stepId(step: BuildUpStep): string {
  return "word" in step ? step.word : step.phrase;
}

/** Whether both voices have a clip of the card. */
export function isVoiced({ lines }: SpokenCard): boolean {
  return voices.every((voice) => lines[voice].clip !== undefined);
}
