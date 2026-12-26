import * as z from "zod/mini";
import { conversationTopic, helloTopic } from "./data/first-conversation.ts";
import { stallTopic } from "./data/stall-talk.ts";
import { firstConversationFrom } from "./first-conversation.ts";
import { stallPhraseIds, stallTalkFrom } from "./stall-talk.ts";
import { lineWords, matchWords, saysWords, type LineWord } from "./line-words.ts";
import {
  buildUpSchema,
  dishSchema,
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

/** The letters of Sound Spelling that a beginner cannot guess, in the order the intro shows them. */
export const specialLetters = ["ʉ", "ɛ", "ɔ", "ə"] as const;

export type SpecialLetter = (typeof specialLetters)[number];

const indexedPackSchema = z.strictObject({
  id,
  automatedChecksPassed: z.boolean(),
  spotCheck: z.nullable(spotCheckSchema),
  isWhole: z.boolean(),
  topic: z.optional(
    z.extend(z.omit(packTopicSchema, { goodToKnow: true }), {
      /** The strokes of the best-known phrase, so a list of Topics loads no pack. */
      strokes: z.record(z.enum(voices), z.array(strokeSchema)),
      /** Whether a line of the Topic is Preview Audio, which its screens say. */
      hasPreviewAudio: z.boolean(),
    }),
  ),
  wordSet: z.optional(
    z.extend(packWordSetSchema, {
      /** A word with sound that the phrase says as it is, best one that its English has too. */
      saidWordId: z.optional(id),
      /** Whether a word is Preview Audio, which its screen says. */
      hasPreviewAudio: z.boolean(),
      /** The letters of its Sound Spelling that English does not have. */
      specialLetters: z.array(z.enum(specialLetters)),
    }),
  ),
  phrases: z.array(indexedPhraseSchema),
  /** `isVoiced` says that both voices have a clip of the word. */
  words: z.array(
    z.strictObject({
      id,
      status,
      meaning: z.string().check(z.minLength(1)),
      isVoiced: z.boolean(),
    }),
  ),
  prices: z.array(z.strictObject({ id, status })),
  /** The English of a dish, so that a search finds it without its pack. */
  dishes: z.array(
    z.pick(dishSchema, { slug: true, status: true, name: true, kind: true, description: true }),
  ),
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
  const said = new Map(packs.flatMap(({ words, phrases }) => [...words, ...phrases].map(spoken)));
  const isWholeConversation = holdsConversation(packs);
  const stallTalkPacks = holdersOfStallTalk(packs);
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
      ...(wordSet === undefined ? {} : { wordSet: indexedWordSet(wordSet, words, said) }),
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
      words: words.map((word) => ({
        id: word.id,
        status: word.status,
        meaning: word.meaning,
        isVoiced: isVoiced(word),
      })),
      prices: prices.map((price) => ({ id: price.id, status: price.status })),
      dishes: dishes.map(({ slug, status: review, name, kind, description }) => ({
        slug,
        status: review,
        name,
        kind,
        description,
      })),
      ...(pack.id === conversationTopic && isWholeConversation
        ? { holdsFirstConversation: true as const }
        : {}),
      ...(pack.id === stallTopic && stallTalkPacks !== undefined ? { stallTalkPacks } : {}),
      buildUps: buildUps.flatMap((buildUp) => indexedBuildUp(buildUp, said)),
    };
  });
}

/** The notes load with the pack, because only the page of a phrase shows them. */
function withoutNotes({
  goodToKnow: _goodToKnow,
  ...topic
}: PackTopic): Omit<PackTopic, "goodToKnow"> {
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
  const holders = packs.filter(({ phrases }) =>
    phrases.some((card) => stallPhraseIds.includes(card.id)),
  );
  const isWhole = stallTalkFrom(holders.flatMap(({ phrases }) => phrases)) !== undefined;
  return isWhole ? holders.map((pack) => pack.id) : undefined;
}

/** The id of the card that a step says. */
export function stepId(step: BuildUpStep): string {
  return "word" in step ? step.word : step.phrase;
}

interface SpokenCard {
  readonly id: string;
  readonly meaning: string;
  readonly lines: Readonly<Record<Voice, WordLine>>;
}

function spoken(card: SpokenCard): readonly [string, SpokenCard] {
  return [card.id, card];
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
  wordSet: PackWordSet,
  words: readonly SpokenCard[],
  said: ReadonlyMap<string, SpokenCard>,
): NonNullable<IndexedPack["wordSet"]> {
  const phrase = said.get(wordSet.endsOn);
  const voiced = words.filter(isVoiced);
  const inPhrase = voiced.filter(
    ({ lines }) =>
      phrase !== undefined && voices.every((voice) => saysWords(phrase.lines[voice], lines[voice])),
  );
  const saidWord =
    inPhrase.find(({ meaning }) => plain(phrase?.meaning ?? "").includes(plain(meaning))) ??
    inPhrase[0];
  return {
    ...wordSet,
    ...(saidWord === undefined ? {} : { saidWordId: saidWord.id }),
    hasPreviewAudio: hasPreviewClip(voiced),
    specialLetters: specialLetters.filter((letter) =>
      voiced.some(({ lines }) =>
        voices.some((voice) =>
          lines[voice].syllables.some(({ soundSpelling }) => soundSpelling.includes(letter)),
        ),
      ),
    ),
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

function isVoiced({ lines }: SpokenCard): boolean {
  return voices.every((voice) => lines[voice].clip !== undefined);
}

function hasPreviewClip(cards: readonly SpokenCard[]): boolean {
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
