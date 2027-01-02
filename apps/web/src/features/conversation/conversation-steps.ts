import {
  conversationPhrases,
  type ConversationCard,
  type FirstConversation,
  type Syllable,
  type Voice,
  type WordLine,
} from "@streetthai/content";
import { meantWords } from "../phrases/word-meanings.ts";
import {
  keysOf,
  otherVoice,
  type Choices,
  type EndPage,
  type Part,
  type StepKey,
} from "./conversation-places.ts";
import type { ConversationStore } from "./conversation-store.ts";

/** How the lines of a part are said, and what stands around them. */
export interface TalkPart {
  readonly first: StepKey;
  /** Whether the Learner remembers the words, and hears the other one before the English shows. */
  readonly isFromMemory: boolean;
  /** The page that Back opens from the first line. Without one Back leaves. */
  readonly before?: EndPage;
  readonly end: EndPage;
}

export const talkParts: Readonly<Record<Part, TalkPart>> = {
  learn: { first: "hello", isFromMemory: false, end: "lines" },
  talk: { first: "own-hello", isFromMemory: true, before: "lines", end: "done" },
};

/** The part that ends on a page, and the part that the page leads to. */
export const endPages: Readonly<Record<EndPage, { readonly after: Part; readonly next: Part }>> = {
  lines: { after: "learn", next: "talk" },
  done: { after: "talk", next: "talk" },
};

export type Speaker = "you" | "neighbour";

export interface StepWord {
  readonly syllables: readonly Syllable[];
  readonly meaning: string;
  /** Whether the Learner puts their own word here, such as their name. */
  readonly isGap: boolean;
}

/** One line of the conversation, in the voice of the one who says it. */
export interface ConversationStep {
  readonly key: StepKey;
  readonly speaker: Speaker;
  readonly card: ConversationCard;
  readonly line: WordLine;
  readonly words: readonly StepWord[];
}

export function speakerOf(key: StepKey): Speaker {
  return neighbourKeys.some((one) => one === key) ? "neighbour" : "you";
}

/** The word of the line that the Learner replaces by their own, or `undefined` when there is none. */
export function gapAt(key: StepKey, { country }: Pick<Choices, "country">): number | undefined {
  if (key === "own-name") return 1;
  return stopsAtGap(key, { country }) ? 2 : undefined;
}

/**
 * Whether the recording stops before the gap. It would say an example there, and another country sounds like
 * the answer of the Learner.
 */
export function stopsAtGap(key: StepKey, { country }: Pick<Choices, "country">): boolean {
  return key === "own-country" && country === "another";
}

/** Whether the word of the Learner stays in the gap while the recording says its example, or nothing, there. */
export function keepsOwnWord(key: StepKey, choices: Pick<Choices, "country" | "name">): boolean {
  return stopsAtGap(key, choices) || (key === "own-name" && choices.name !== "");
}

/** The line behind a key. The neighbour has the other voice than the Learner. */
export function stepOf(
  conversation: FirstConversation,
  key: StepKey,
  { voice, choices }: StepLook,
): ConversationStep {
  const speaker = speakerOf(key);
  const card = cardOf(conversation, key, choices);
  const line = card.lines[speaker === "you" ? voice : otherVoice(voice)];
  const gap = gapAt(key, choices);
  const words = meantWords(line).map(({ syllables, meaning }, index) => ({
    syllables,
    meaning,
    isGap: index === gap,
  }));
  return { key, speaker, card, line, words };
}

export interface StepLook {
  /** The voice of the Learner's polite word. */
  readonly voice: Voice;
  readonly choices: Choices;
}

/** What was kept, without the countries and occupations that this conversation does not have. */
export function knownChoices(
  { countries, moreCountries, occupations, moreOccupations }: FirstConversation,
  { name, country, ownCountry, occupation }: Choices,
): Choices {
  return {
    name,
    ownCountry,
    country:
      country === undefined || knows([...countries, ...moreCountries], country)
        ? country
        : "another",
    occupation:
      occupation === undefined || knows([...occupations, ...moreOccupations], occupation)
        ? occupation
        : "none",
  };
}

/** What the Learner says in the conversation, their own hello first. */
export function ownKeys(choices: Pick<Choices, "occupation">): readonly StepKey[] {
  return keysOf("talk", choices).filter((key) => speakerOf(key) === "you");
}

/**
 * The ids of the phrases and words that the Learner has said once the talk is over. A country without a line is
 * not among them, because the page showed another one in its place.
 */
export function saidIds(choices: Choices): readonly string[] {
  return idsAt(keysOf("learn", choices), choices);
}

/**
 * The same for somebody who may have left the conversation halfway: the lines before the one where they stopped. It
 * only reads, because the app notes the lines as met at the end of the conversation alone.
 */
export function saidSoFar(
  store: Pick<ConversationStore, "read" | "readPlace" | "hasSaidLines">,
): readonly string[] {
  const choices = store.read();
  const place = store.readPlace();
  if (store.hasSaidLines() || (place !== undefined && place.part !== "learn"))
    return saidIds(choices);
  if (place === undefined) return [];
  const keys = keysOf("learn", { occupation: undefined });
  return idsAt(keys.slice(0, keys.indexOf(place.key)), choices);
}

/** Sound Spelling as it is written and read out, such as `sà-wàt-dii`. */
export function spelled(syllables: readonly Pick<Syllable, "soundSpelling">[]): string {
  return syllables.map(({ soundSpelling }) => soundSpelling).join("-");
}

const neighbourKeys = [
  "hello",
  "name",
  "ask-country",
  "ask-work",
  "nice-too",
] as const satisfies readonly StepKey[];

function idsAt(keys: readonly StepKey[], { country, occupation }: Choices): readonly string[] {
  const { hello, myName, askName, niceToMeetYou } = conversationPhrases;
  const ids: Partial<Record<StepKey, string | undefined>> = {
    hello,
    "own-name": myName,
    "ask-name": askName,
    "own-country": country === "another" ? undefined : country,
    "own-work": occupation === "none" ? undefined : occupation,
    nice: niceToMeetYou,
  };
  return keys.flatMap((key) => ids[key] ?? []);
}

function knows(cards: readonly ConversationCard[], id: string): boolean {
  return cards.some((card) => card.id === id);
}

function cardOf(
  { lines, countries, moreCountries, occupations, moreOccupations }: FirstConversation,
  key: StepKey,
  { country, occupation }: Choices,
): ConversationCard {
  switch (key) {
    case "own-hello":
    case "hello":
      return lines.hello;
    case "own-name":
      return lines.myName;
    case "ask-name":
      return lines.askName;
    case "name":
      return lines.beeName;
    case "ask-country":
      return lines.askCountry;
    case "own-country":
      return (
        [...countries, ...moreCountries].find(({ id }) => id === country) ?? lines.exampleCountry
      );
    case "ask-work":
      return lines.askWork;
    case "own-work":
      return (
        [...occupations, ...moreOccupations].find(({ id }) => id === occupation) ??
        occupations[0] ??
        lines.askWork
      );
    case "nice":
      return lines.niceToMeetYou;
    case "nice-too":
      return lines.niceToMeetYouToo;
  }
}
