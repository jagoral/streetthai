import { learnName } from "../../components/learn-name.ts";
import { spokenTones } from "../../lib/spoken-tones.ts";
import { conversationTopicTitle, type Voice } from "@streetthai/content";
import {
  keysOf,
  noChoices,
  type Choices,
  type EndPage,
  type Part,
  type Place,
  type StepKey,
} from "./conversation-places.ts";
import {
  hidesWords,
  isAsking,
  isFromMemory,
  isListening,
  keyOf,
  type ConversationRun,
} from "./conversation-run.ts";
import {
  gapAt,
  keepsOwnWord,
  spelled,
  stopsAtGap,
  type ConversationStep,
  type Speaker,
} from "./conversation-steps.ts";
import { conversationTitle } from "./conversation-title.ts";
import { whyHighPoliteWord } from "../../lib/high-polite-word.ts";
import { vowelHelp } from "../sounds/vowel-help.ts";

/** A note under the line. The part in `now` is what the Learner does now, and stands out. */
export interface Note {
  readonly now?: string;
  readonly text: string;
  /** A word in Sound Spelling between `text` and `after`. */
  readonly sound?: string;
  readonly after?: string;
  /** A new letter of the line, which stands large beside how to say it. */
  readonly letter?: LetterHelp;
}

export interface LetterHelp {
  readonly letter: string;
  readonly text: string;
  /** Another new letter of the line, small under the first one. */
  readonly other?: Pick<LetterHelp, "letter" | "text">;
}

/** The id of the note, which describes the name field. */
export const noteId = "conversation-note";

/** What the page says about a clip that did not load. */
export const failedText = "This recording did not load. You can read the line and go on.";

/** What a page with the Learner's lines says, and its two buttons. */
export interface EndPageCopy {
  readonly title: string;
  readonly text: string;
  /** The filled button, and then the quiet one. */
  readonly buttons: readonly [EndPageButton, EndPageButton];
}

export interface EndPageButton {
  readonly leads: "to-talk" | "away";
  readonly label: string;
}

export const endPageCopy: Readonly<Record<EndPage, EndPageCopy>> = {
  lines: {
    title: "These are your lines.",
    text: "Now talk with Bee from memory. You can show the words at any time.",
    buttons: [
      { leads: "to-talk", label: "Talk with Bee" },
      { leads: "away", label: `Go to ${learnName}` },
    ],
  },
  done: {
    title: "You can introduce yourself in Thai.",
    text: `Say hello to someone today. You will find the introduction again under Phrases, in the Topic “${conversationTopicTitle}”.`,
    buttons: [
      { leads: "away", label: `Go to ${learnName}` },
      { leads: "to-talk", label: "Talk with Bee again" },
    ],
  },
};

export interface OpenLine {
  readonly line: number;
  readonly lines: number;
  /** Whether somebody new goes through the lines before anything else in the app. */
  readonly isIntroduction: boolean;
}

/** What the header says about the open line, and the button that leaves the conversation. */
export interface HeaderCopy {
  /** Which line it is, such as "Introduction, 2 of 10". */
  readonly place: string;
  readonly wayOut: string;
}

/**
 * The lines are the introduction whenever they are open, so that whoever looks for that word finds it again. Only
 * somebody new skips it: whoever opens it later, or talks from memory, has an ordinary way to the first tab.
 */
export function headerCopy(part: Part, { line, lines, isIntroduction }: OpenLine): HeaderCopy {
  const isIntro = isIntroduction && part === "learn";
  const name = part === "talk" ? "Talk with Bee" : "Introduction";
  return {
    place: `${name}, ${line} of ${lines}`,
    wayOut: isIntro ? "Skip introduction" : endPageCopy.done.buttons[0].label,
  };
}

/** What the landing page says over Start about the conversation that it opens. */
export const introductionCopy = {
  title: conversationTitle,
  text: `You meet your neighbour Bee and say who you are in ${keysOf("learn", noChoices).length} short lines. Then come everyday phrases. You can skip it and find it again under Phrases.`,
} as const;

/** English as the screens write it, with a curly apostrophe. */
export function asCopy(text: string): string {
  return text.replaceAll("'", "’");
}

/** Who has the turn, in words. */
export function turnLabel(place: Place, speaker: Speaker): string {
  if (speaker === "you") return "Your turn";
  return `${knowsName(place) ? other.name : other.stranger} says`;
}

/** The English of a line, with the Learner's own word when it stands there. */
export function meaningOfStep({ key, card }: ConversationStep, choices: Choices): string {
  if (key === "own-name") return choices.name === "" ? "My name’s …" : `My name’s ${choices.name}.`;
  if (stopsAtGap(key, choices))
    return choices.ownCountry === "" ? "I’m from …" : `I’m from ${choices.ownCountry}.`;
  return asCopy(card.meaning);
}

/** The English while the line may sound. Where the Learner's own name stands, it tells what the recording says. */
export function saidMeaning(step: ConversationStep, choices: Choices, isPlaying: boolean): string {
  if (!isPlaying || stopsAtGap(step.key, choices)) return meaningOfStep(step, choices);
  return keepsOwnWord(step.key, choices) ? saysSam : asCopy(step.card.meaning);
}

/** The title of the open line. */
export function titleOfStep(run: ConversationRun, step: ConversationStep): string {
  if (isListening(run)) return `Listen to ${other.name}.`;
  return run.isOpen ? meaningOfStep(step, run.choices) : asCopy(step.card.meaning);
}

/** What stands over the small line, such as "Bee: What do you do?". While it sounds it says what the clip says. */
export function labelBefore(run: ConversationRun, before: ConversationStep): string {
  const isStranger = before.key === "hello" && run.place.part === "learn";
  const who = before.speaker === "you" ? "You" : isStranger ? other.stranger : other.name;
  const isPlaying = run.saying?.what === "before";
  const meaning = saidMeaning(before, run.choices, isPlaying);
  return `${who}: ${meaning}`;
}

/** What the Learner puts into the gap, or what belongs there. */
export function gapWord(key: StepKey, choices: OwnWords): string {
  return ownWord(key, choices) || gapHint(key);
}

/** The name or the country that the Learner wrote, and empty text before that. */
export function ownWord(key: StepKey, { name, ownCountry }: OwnWords): string {
  return key === "own-name" ? name : ownCountry;
}

/** What belongs into the gap. */
export function gapHint(key: StepKey): string {
  return key === "own-name" ? "your name" : "your country";
}

type OwnWords = Pick<Choices, "name" | "ownCountry">;

/** The line as it is read out: its Sound Spelling, with the Learner's own word in the gap. */
export function spokenLine({ isOpen, choices }: SpokenLook, { key, words }: ConversationStep) {
  return words
    .map((word) => (isOpen && word.isGap ? gapWord(key, choices) : spelled(word.syllables)))
    .join(" ");
}

/** The line for whoever reads it word by word: each syllable with its tone, and the own word in the gap without. */
export function spokenLineTones({ isOpen, choices }: SpokenLook, { key, words }: ConversationStep) {
  return words
    .map((word) => (isOpen && word.isGap ? gapWord(key, choices) : spokenTones(word.syllables)))
    .join(", ");
}

export type SpokenLook = Pick<ConversationRun, "isOpen" | "choices">;

/** How many words of a long line stay while the Learner remembers the rest. */
export function hintsOf(key: StepKey): number {
  if (key === "own-country") return 2;
  return key === "own-work" || key === "nice" ? 1 : 0;
}

/** What stands for the hidden words for a screen reader. */
export function hiddenLine({ key, words }: ConversationStep): string {
  const start = words.slice(0, hintsOf(key)).map(({ syllables }) => spelled(syllables));
  return [
    "The words are hidden.",
    ...(start.length > 0 ? [`It starts with ${start.join(" ")}.`] : []),
  ].join(" ");
}

/** The note under the line, or `undefined` when nothing has to be said. */
export function noteOf(
  run: ConversationRun,
  step: ConversationStep,
  voice: Voice,
): Note | undefined {
  const { key, words } = step;
  if (run.hasFailed) return { text: failedText };
  if (run.isWriting)
    return {
      text:
        key === "own-name"
          ? "Your name stays on this device. The recording does not say it."
          : "If your country is not in our lists, we have no Thai name and no sound for it yet. The English name is fine. It stays on this device.",
    };
  const isPlaying = run.saying?.what === "line";
  if (isFromMemory(run)) return talkNote(run, step, isPlaying);
  const isNow = run.isHeard && !isPlaying;
  const listenFirst: Note = isNow ? { now: "Now say it.", text: "" } : { text: "Listen first." };
  switch (key) {
    case "hello":
      return {
        text: "You meet your neighbour. The colour shows the tone of each syllable. Another tone can make another word.",
      };
    case "own-name":
      if (isPlaying && run.isOpen) return { text: saysSamNow, letter: newVowel };
      return run.isOpen
        ? {
            now: "Now say it with your own name.",
            text: "",
            letter: newVowel,
          }
        : {
            text: "Press Play, then say it aloud or in your head. The microphone is off.",
            letter: { ...newVowel, other: vowelOfSam },
          };
    case "ask-name": {
      if (voice === "female") {
        const text = whyHighPoliteWord(voice, "question");
        return isNow ? { now: "Now say it.", text } : { text: `Listen first. ${text}` };
      }
      return isNow
        ? listenFirst
        : { text: "Listen first. With the polite word, you can ask anyone you have just met." };
    }
    case "name":
      return {
        text: "Thai often leaves out “I” and “my”. This line says: name, Bee, polite word.",
      };
    case "ask-country":
      return voice === "male" ? { text: whyHighPoliteWord(voice, "question") } : undefined;
    case "own-country":
      if (!stopsAtGap(key, run.choices)) return listenFirst;
      return isNow
        ? {
            now: "Now say it with your own country.",
            text: run.choices.ownCountry === "" ? "You can use its English name for now." : "",
          }
        : { ...saysOnly(words), text: "Listen first. The recording says only" };
    case "own-work":
      return listenFirst;
    case "nice":
      if (isNow)
        return {
          now: "Now say all of it.",
          text: "Press Play to hear it again, or Slower to hear it slowly.",
        };
      return run.hasPaused
        ? listenFirst
        : {
            text: "The recording waits after",
            sound: spelled(words[0]?.syllables ?? []),
            after: ". Say this word there.",
          };
    case "nice-too":
      return {
        text: "Say this when you meet someone for the first time. It is rather formal.",
      };
    case "ask-work":
    case "own-hello":
      return undefined;
  }
}

/** A note as one text, for a screen reader. */
export function plainNote({ now, text, sound, after = "", letter }: Note): string {
  return [
    now,
    sound === undefined ? text : `${text} ${sound}${after}`,
    letter && `${letter.letter}: ${letter.text}`,
    letter?.other && `${letter.other.letter} ${letter.other.text}`,
  ]
    .filter(Boolean)
    .join(" ");
}

/** What a screen reader hears once a line has settled: who, English, Sound Spelling and the note. */
export function statusOf(run: ConversationRun, step: ConversationStep, voice: Voice): string {
  if (run.isWriting) return "";
  const note = noteOf(run, step, voice);
  const label = turnLabel(run.place, step.speaker);
  return [
    `${label}: ${titleOfStep(run, step)}`,
    ...(hidesWords(run) ? [] : [`${spokenLine(run, step)}.`]),
    ...(note === undefined ? [] : [plainNote(note)]),
    ...(isAsking(run) ? [questionOf(run)] : []),
  ].join(" ");
}

/** What the Learner chooses under a question of Bee. */
export function questionOf(run: Pick<ConversationRun, "place">): string {
  return keyOf(run) === "ask-country" ? "Choose your country." : "Choose your answer.";
}

/** The name of a country on its button, from the line "I'm from the UK." */
export function countryName(meaning: string): string {
  const name = asCopy(meaning)
    .replace(/^I’m from /u, "")
    .replace(/\.$/u, "");
  return name.replace(/^the /u, "The ");
}

/** Whether the neighbour has said their name. */
function knowsName(place: Place): boolean {
  if (place.part !== "learn") return true;
  const keys = keysOf("learn", { occupation: undefined });
  return keys.indexOf(place.key) >= keys.indexOf("name");
}

function talkNote(
  { isHeard, isOpen, choices }: ConversationRun,
  { key, speaker, words }: ConversationStep,
  isPlaying: boolean,
): Note | undefined {
  if (speaker === "neighbour") return undefined;
  if (isPlaying && key === "own-name") return { text: isOpen ? saysSamNow : "Sam is an example." };
  if (isPlaying && gapAt(key, choices) !== undefined) return saysOnly(words);
  if (isHeard) return { text: "Say it once more, or go on." };
  if (key === "own-name")
    return { text: "Say your name, lips spread for", sound: newVowel.letter, after: "." };
  return { text: tasks[key] ?? "" };
}

/** The polite word that ends the line, which a woman says in another tone in a question. */
/** Its bar looks like deleted text inside a word, so it stands alone too. The sound intro teaches it again. */
const newVowel: LetterHelp = {
  letter: "ʉ",
  text: `This letter is a vowel. ${vowelHelp["ʉ"]}`,
};
/** The recording has only the example, also when the line shows the name that the Learner wrote. */
const saysSam = "The recording says “Sam”.";
const saysSamNow = `${saysSam} Say your own name.`;

/** The vowel of the example, which leaves the line with it. */
const vowelOfSam = { letter: "ɛ", text: "in Sam: say “e” as in “bed”." } as const;

/** What a recording says that stops before the word of the Learner. */
function saysOnly(words: ConversationStep["words"]): Note {
  const said = words.slice(
    0,
    words.findIndex(({ isGap }) => isGap),
  );
  return {
    text: "The recording says only",
    sound: said.map(({ syllables }) => spelled(syllables)).join(" "),
    after: ". You say the rest.",
  };
}

/** The one who talks with the Learner, before and after they said their name. */
const other = { stranger: "Your neighbour", name: "Bee" } as const;

const tasks: Partial<Record<StepKey, string>> = {
  "own-hello": "Say hello. Then press Play to check yourself.",
  "ask-name": "Ask for Bee’s name.",
  "own-country": "Say where you are from.",
  "own-work": "Say what you do.",
  nice: "Say that it is nice to meet Bee.",
};
