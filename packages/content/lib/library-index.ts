import * as z from "zod/mini";
import { conversationTopic, helloTopic } from "./data/first-conversation.ts";
import { stallTopic } from "./data/stall-talk.ts";
import { isSoundIntroWord } from "./data/sound-intro.ts";
import { firstConversationFrom } from "./first-conversation.ts";
import { holdsStallLine, stallTalkFrom } from "./stall-talk.ts";
import { lineWords, matchWords, type LineWord } from "./line-words.ts";
import {
  buildUpSchema,
  hasBothVoices,
  mostReplies,
  packTopicSchema,
  packWordSetSchema,
  reviewStatuses,
  spotCheckSchema,
  syllableSchema,
  voices,
  type BuildUp,
  type BuildUpStep,
  type PackTopic,
  type PackWord,
  type PackWordSet,
  type StudioPack,
  type Syllable,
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

/** Makes the index of `packs`. The pipeline writes it to `src/content/index.json`. */
export function indexOf(packs: readonly StudioPack[]): LibraryIndex {
  const said = spokenCards(packs);
  const isWholeConversation = holdsConversation(packs);
  const stallTalkPacks = holdersOfStallTalk(packs);
  const steps = new Set(packs.flatMap(({ buildUps }) => buildUps.flatMap(stepIds)));
  return packs.map(({ topic, wordSet, phrases, words, prices, dishes, buildUps, ...pack }) => {
    const best = phrases.find((card) => card.id === topic?.bestKnown);
    return {
      ...pack,
      ...(topic === undefined || best === undefined
        ? {}
        : {
            topic: {
              ...withoutNotes(topic),
              strokes: {
                male: strokesOf(best.lines.male.syllables),
                female: strokesOf(best.lines.female.syllables),
              },
              hasPreviewAudio: hasPreviewClip(phrases),
            },
          }),
      ...(wordSet === undefined ? {} : { wordSet: indexedWordSet(wordSet, words) }),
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
      words: words
        .filter((word) => topic !== undefined || isSoundIntroWord(word) || steps.has(word.id))
        .filter(hasBothVoices)
        .map((word) => ({
          id: word.id,
          status: word.status,
          meaning: word.meaning,
          isVoiced: isVoiced(word),
        })),
      prices: prices.map(counted),
      dishes: dishes.map(counted),
      ...(pack.id === conversationTopic && isWholeConversation
        ? { holdsFirstConversation: true as const }
        : {}),
      ...(pack.id === stallTopic && stallTalkPacks !== undefined ? { stallTalkPacks } : {}),
      buildUps: buildUps.flatMap((buildUp) => indexedBuildUp(buildUp, said)),
    };
  });
}

/** The notes and the Cues beside replies load with the pack, because only the page of a phrase shows them. */
function withoutNotes({
  goodToKnow: _goodToKnow,
  cues: _cues,
  ...topic
}: PackTopic): Omit<PackTopic, "goodToKnow" | "cues"> {
  return topic;
}

function holdsConversation(packs: readonly StudioPack[]): boolean {
  const holders = packs.filter((pack) => pack.id === conversationTopic || pack.id === helloTopic);
  return (
    firstConversationFrom({
      phrases: holders.flatMap(({ phrases }) => phrases),
      words: [],
    }) !== undefined
  );
}

/** The packs whose phrases the talk at the stall needs, or `undefined` while one of its lines is missing. */
function holdersOfStallTalk(packs: readonly StudioPack[]): string[] | undefined {
  const holders = packs.filter(holdsStallLine);
  const isWhole = stallTalkFrom(holders) !== undefined;
  return isWhole ? holders.map((pack) => pack.id) : undefined;
}

/** The id of the card that a step says. */
export function stepId(step: BuildUpStep): string {
  return "word" in step ? step.word : step.phrase;
}

/** A card that both voices say. */
export interface SpokenCard {
  readonly id: string;
  readonly meaning: string;
  readonly lines: Readonly<Record<Voice, WordLine>>;
}

/** The words and phrases of `packs` that both voices say, by id. */
export function spokenCards(packs: readonly StudioPack[]): ReadonlyMap<string, SpokenCard> {
  return new Map(
    packs
      .flatMap(({ words, phrases }): SpokenCard[] => [...words.filter(hasBothVoices), ...phrases])
      .map((card) => [card.id, card]),
  );
}

function indexedBuildUp(
  buildUp: BuildUp,
  said: ReadonlyMap<string, SpokenCard>,
): readonly z.infer<typeof indexedBuildUpSchema>[] {
  const cards = buildUp.steps.flatMap((step) => said.get(stepId(step)) ?? []);
  const isWhole = cards.length === buildUp.steps.length && cards.every(isVoiced);
  const [first] = cards;
  if (!isWhole || first === undefined) return [];
  const tones = { male: newTones(cards, "male"), female: newTones(cards, "female") };
  return [{ ...buildUp, meaning: first.meaning, tones }];
}

function indexedWordSet(
  { note: _note, ...wordSet }: PackWordSet,
  words: readonly PackWord[],
): NonNullable<IndexedPack["wordSet"]> {
  const voiced = words.filter(hasBothVoices).filter(isVoiced);
  return { ...wordSet, voiced: voiced.map((word) => word.status) };
}

function counted({ status: review }: z.infer<typeof countedSchema>): z.infer<typeof countedSchema> {
  return { status: review };
}

function stepIds({ steps }: BuildUp): readonly string[] {
  return steps.map(stepId);
}

/** Whether both voices have a clip of the card. */
export function isVoiced({ lines }: SpokenCard): boolean {
  return voices.every((voice) => lines[voice].clip !== undefined);
}

/** Whether a line of the cards is Preview Audio. */
export function hasPreviewClip(cards: readonly SpokenCard[]): boolean {
  return cards.some(({ lines }) => voices.some((voice) => lines[voice].clip?.source === "preview"));
}

function newTones(cards: readonly SpokenCard[], voice: Voice): Syllable["tone"][] {
  let before: readonly LineWord[] = [];
  return cards.map(({ lines }) => {
    const words = lineWords(lines[voice]);
    const matches = matchWords(before, words);
    before = words;
    return firstTone((words[matches.indexOf(undefined)] ?? words[0])?.syllables ?? []);
  });
}

function firstTone([first]: readonly Syllable[]): Syllable["tone"] {
  return first?.tone ?? "mid";
}

function strokesOf(syllables: readonly Syllable[]): Stroke[] {
  return syllables.map(({ tone, joinsNext }) => ({ tone, joinsNext }));
}
