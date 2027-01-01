import { isSoundIntroWord } from "./data/sound-intro.ts";
import { conversationTopic, helloTopic, stallTopic } from "./data/talk-topics.ts";
import { firstConversationFrom } from "./first-conversation.ts";
import {
  isVoiced,
  stepId,
  type IndexedPack,
  type LibraryIndex,
  type SpokenCard,
  type Stroke,
} from "./library-index.ts";
import { lineWords, matchWords, type LineWord } from "./line-words.ts";
import {
  hasBothVoices,
  voices,
  type BuildUp,
  type PackTopic,
  type PackWord,
  type PackWordSet,
  type StudioPack,
  type Syllable,
  type Voice,
} from "./schema.ts";
import { holdsStallLine, stallTalkFrom } from "./stall-talk.ts";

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
): IndexedPack["buildUps"] {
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

function counted({ status }: IndexedPack["prices"][number]): IndexedPack["prices"][number] {
  return { status };
}

function stepIds({ steps }: BuildUp): readonly string[] {
  return steps.map(stepId);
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
