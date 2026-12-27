import {
  conversationCountries,
  conversationOccupations,
  conversationPhrases,
  conversationReplies,
  moreConversationCountries,
  moreConversationOccupations,
} from "./data/first-conversation.ts";
import { lineWords } from "./line-words.ts";
import { voices, type PhraseCard, type Voice, type WordCard, type WordLine } from "./schema.ts";

/** One line of the first conversation, with both clips and its Word Meanings. */
export interface ConversationCard {
  readonly id: string;
  readonly meaning: string;
  readonly lines: Readonly<Record<Voice, WordLine>>;
}

/** What the Learner and the neighbour say to each other when they meet. */
export interface FirstConversation {
  readonly lines: Readonly<Record<ConversationLineId, ConversationCard>>;
  /** The countries that the Learner may choose. The example country is always one of them. */
  readonly countries: readonly ConversationCard[];
  /** The countries behind "Another country". Empty while none of them has its clips. */
  readonly moreCountries: readonly ConversationCard[];
  /** What the Learner may say about their work. There is at least one. */
  readonly occupations: readonly ConversationCard[];
  /** The jobs behind "Another job". Empty while fewer than two have their clips, because one is no list. */
  readonly moreOccupations: readonly ConversationCard[];
}

export interface ConversationSource {
  readonly phrases: readonly PhraseCard[];
  readonly words: readonly WordCard[];
}

/**
 * Puts the conversation together, or returns `undefined` while a line that it needs is missing.
 * A placeholder counts as missing, because only an internal build shows it.
 */
export function firstConversationFrom(source: ConversationSource): FirstConversation | undefined {
  const phrases = source.phrases.filter(isReal);
  const words = source.words.filter(isReal);
  const phrase = (id: string) => voiced(phrases.find((card) => card.id === id));
  const said = (id: string) => phrase(id) ?? voiced(words.find((card) => card.id === id));
  const reply = ({ to, place, wordMeanings }: NeighbourLine) => {
    const variant = phrases.find(({ id }) => id === to)?.replyVariants[place];
    if (variant === undefined || !fits(variant.lines, wordMeanings)) return undefined;
    return voiced({
      id: `${to} ${place + 1}`,
      meaning: variant.meaning,
      lines: {
        male: { ...variant.lines.male, wordMeanings: [...wordMeanings] },
        female: { ...variant.lines.female, wordMeanings: [...wordMeanings] },
      },
    });
  };
  const hello = phrase(conversationPhrases.hello);
  const myName = phrase(conversationPhrases.myName);
  const askName = phrase(conversationPhrases.askName);
  const askWork = phrase(conversationPhrases.askWork);
  const niceToMeetYou = phrase(conversationPhrases.niceToMeetYou);
  const exampleCountry = phrase(conversationPhrases.exampleCountry);
  const beeName = reply(conversationReplies.beeName);
  const askCountry = reply(conversationReplies.askCountry);
  const niceToMeetYouToo = reply(conversationReplies.niceToMeetYouToo);
  const moreOccupations = moreConversationOccupations.flatMap((id) => said(id) ?? []);
  const occupations = conversationOccupations.flatMap((id) => phrase(id) ?? []);
  if (
    hello === undefined ||
    myName === undefined ||
    askName === undefined ||
    askWork === undefined ||
    niceToMeetYou === undefined ||
    exampleCountry === undefined ||
    beeName === undefined ||
    askCountry === undefined ||
    niceToMeetYouToo === undefined ||
    occupations.length === 0
  )
    return undefined;
  return {
    lines: {
      hello,
      myName,
      askName,
      beeName,
      askCountry,
      exampleCountry,
      askWork,
      niceToMeetYou,
      niceToMeetYouToo,
    },
    countries: conversationCountries.flatMap((id) => said(id) ?? []),
    moreCountries: moreConversationCountries.flatMap((id) => said(id) ?? []),
    occupations,
    moreOccupations: moreOccupations.length < 2 ? [] : moreOccupations,
  };
}

/** Whether a card is more than a placeholder. */
export function isReal({ status }: Pick<PhraseCard, "status">): boolean {
  return status !== "placeholder";
}

/** The card without what the conversation does not need, or `undefined` when a voice has no clip of it. */
export function voiced(card: ConversationCard | undefined): ConversationCard | undefined {
  if (card === undefined || voices.some((voice) => card.lines[voice].clip === undefined))
    return undefined;
  const { id, meaning, lines } = card;
  return { id, meaning, lines };
}

type ConversationLineId = keyof typeof conversationPhrases | keyof typeof conversationReplies;

interface NeighbourLine {
  readonly to: string;
  readonly place: number;
  readonly wordMeanings: readonly string[];
}

/** Whether every word of the line but the polite one has a meaning. */
function fits(lines: ConversationCard["lines"], wordMeanings: readonly string[]): boolean {
  return voices.every((voice) => {
    const words = lineWords(lines[voice]).filter(({ isParticle }) => !isParticle);
    return words.length === wordMeanings.length;
  });
}
