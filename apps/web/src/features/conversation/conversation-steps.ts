import {
  conversationPhrases,
  type ConversationCard,
  type FirstConversation,
  type Syllable,
  type Voice,
  type WordLine,
} from "@streetthai/content";
import { meantWords } from "../phrases/word-meanings.ts";

/** What the Learner said about themselves. It stays on this device. */
export interface Choices {
  /** Empty until they write one. */
  readonly name: string;
  /** The id of a country, or `another` for one without a line. */
  readonly country: string | undefined;
  /** What the Learner wrote for a country without a line. It stays on the device, as the name does. */
  readonly ownCountry: string;
  /** The id of an occupation, or `none`, which takes the question back. */
  readonly occupation: string | undefined;
}

export type StepKey = (typeof stepKeys)[number];

/** `learn`: line by line. `talk`: the same conversation from memory, which the Learner begins. */
export type Part = "learn" | "talk";

/** A page with the Learner's lines. `lines`: before Talk with Bee. `done`: after it. */
export type EndPage = "lines" | "done";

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

export const noChoices: Choices = {
  name: "",
  country: undefined,
  ownCountry: "",
  occupation: undefined,
};

/**
 * The keys of the lines in the order they are said. After “None of these” there is no line about work. The
 * talk from memory leaves its question out too, but whoever starts the lines again is asked again.
 */
export function keysOf(
  part: Part,
  { occupation }: Pick<Choices, "occupation">,
): readonly StepKey[] {
  return stepKeys.filter((key) => {
    if (key === "own-hello") return part === "talk";
    if (occupation !== "none") return true;
    return key !== "own-work" && (key !== "ask-work" || part === "learn");
  });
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
  { countries, moreCountries, occupations }: FirstConversation,
  { name, country, ownCountry, occupation }: Choices,
): Choices {
  return {
    name,
    ownCountry,
    country:
      country === undefined || knows([...countries, ...moreCountries], country)
        ? country
        : "another",
    occupation: occupation === undefined || knows(occupations, occupation) ? occupation : "none",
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
export function saidIds({ country, occupation }: Choices): readonly string[] {
  const { hello, myName, askName, niceToMeetYou } = conversationPhrases;
  const ownCountry = country === undefined || country === "another" ? [] : [country];
  const work = occupation === undefined || occupation === "none" ? [] : [occupation];
  return [hello, myName, askName, ...ownCountry, ...work, niceToMeetYou];
}

/** Sound Spelling as it is written and read out, such as `sà-wàt-dii`. */
export function spelled(syllables: readonly Pick<Syllable, "soundSpelling">[]): string {
  return syllables.map(({ soundSpelling }) => soundSpelling).join("-");
}

export function otherVoice(voice: Voice): Voice {
  return voice === "male" ? "female" : "male";
}

const stepKeys = [
  "own-hello",
  "hello",
  "own-name",
  "ask-name",
  "name",
  "ask-country",
  "own-country",
  "ask-work",
  "own-work",
  "nice",
  "nice-too",
] as const;

const neighbourKeys = [
  "hello",
  "name",
  "ask-country",
  "ask-work",
  "nice-too",
] as const satisfies readonly StepKey[];

function knows(cards: readonly ConversationCard[], id: string): boolean {
  return cards.some((card) => card.id === id);
}

function cardOf(
  { lines, countries, moreCountries, occupations }: FirstConversation,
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
      return occupations.find(({ id }) => id === occupation) ?? occupations[0] ?? lines.askWork;
    case "nice":
      return lines.niceToMeetYou;
    case "nice-too":
      return lines.niceToMeetYouToo;
  }
}
