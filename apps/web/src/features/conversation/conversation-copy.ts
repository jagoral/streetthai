import { spokenTones } from "../../lib/spoken-tones.ts";
import { conversationTopicTitle, politeWords, type Voice } from "@streetthai/content";
import {
  asksOfBee,
  hidesLetters,
  isAsking,
  isAskingPrice,
  isFromMemory,
  isListening,
  keyOf,
  type ConversationRun,
  type Place,
} from "./conversation-run.ts";
import {
  gapAt,
  keysOf,
  spelled,
  stopsAtGap,
  type Choices,
  type ConversationStep,
  type EndPage,
  type Speaker,
  type StepKey,
} from "./conversation-steps.ts";
import { highPoliteReason, whyHighPoliteWord } from "../../lib/high-polite-word.ts";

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
}

/** The id of the note, which describes the name field. */
export const noteId = "conversation-note";

/** What the page says about a clip that did not load. */
export const failedText = "This recording did not load. You can read the line and go on.";

/** What a page with the Learner's lines says, and its two buttons. */
export interface EndPageCopy {
  readonly title: string;
  readonly text: string;
  /** Whether each line has a Play sign, and the page says what kind of sound it has. */
  readonly showsPlay?: boolean;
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
      { leads: "away", label: "Go to Home" },
    ],
  },
  done: {
    title: "You can introduce yourself in Thai.",
    text: `Say hello to someone today. Your lines are in the Topic “${conversationTopicTitle}”.`,
    buttons: [
      { leads: "away", label: "Go to Home" },
      { leads: "to-talk", label: "Talk with Bee again" },
    ],
  },
  paid: {
    title: "Your tea is paid for.",
    text: "Say the same lines at a stall today:",
    showsPlay: true,
    buttons: [
      { leads: "away", label: "Done" },
      { leads: "to-talk", label: "Say it all again" },
    ],
  },
};

/** What stands over the first line of a talk, where no line was said before. */
export function sceneOf(place: Place): Scene | undefined {
  return place.part === "stall"
    ? { place: "At the drinks stall", text: "You have just ordered an iced tea." }
    : undefined;
}

export interface Scene {
  readonly place: string;
  readonly text: string;
}

/** English as the screens write it, with a curly apostrophe. */
export function asCopy(text: string): string {
  return text.replaceAll("'", "’");
}

/** Who has the turn, in words. */
export function turnLabel(
  { place, pickedPrice }: Pick<ConversationRun, "place" | "pickedPrice">,
  speaker: Speaker,
): string {
  if (speaker === "you" || isAskingPrice({ place, pickedPrice })) return "Your turn";
  if (place.part === "stall") return `The ${seller} says`;
  return `${knowsName(place) ? other.name : other.stranger} says`;
}

/** The button that leads back to the place where the conversation was left. */
export function goOnLabel(place: Place, choices: Pick<Choices, "occupation">): string {
  if (!("key" in place)) return "Go on to your lines";
  const line = keysOf(place.part, choices).indexOf(place.key) + 1;
  if (place.part === "talk") return line === 0 ? "Go on with Bee" : `Go on with Bee, line ${line}`;
  return line === 0 ? "Go on" : `Go on from line ${line}`;
}

/**
 * The quiet button under it, which opens the first line, or the line where a practice was left. After these
 * lines it says how many come, because the talk has a line 1 too. "Again" says that the Learner knows them,
 * and "first" that the talk still comes after them.
 */
export function startAgainLabel(
  place: Place,
  choices: Pick<Choices, "occupation">,
  practice?: Place,
): string {
  const lines = keysOf("learn", choices);
  if (practice !== undefined && "key" in practice) {
    const line = lines.indexOf(practice.key) + 1;
    return line === 0 ? "Go on practising" : `Go on practising, line ${line}`;
  }
  return place.part === "learn"
    ? "Start again from line 1"
    : `Practise all ${lines.length} lines again first`;
}

/** The English of a line, with the Learner's own word when it stands there. */
export function meaningOfStep({ key, card }: ConversationStep, choices: Choices): string {
  if (key === "own-name") return choices.name === "" ? "My name’s …" : `My name’s ${choices.name}.`;
  if (stopsAtGap(key, choices))
    return choices.ownCountry === "" ? "I’m from …" : `I’m from ${choices.ownCountry}.`;
  return asCopy(card.meaning);
}

/** The English while the line may sound. A recording with an example says that one. */
export function saidMeaning(step: ConversationStep, choices: Choices, isPlaying: boolean): string {
  return isPlaying && !stopsAtGap(step.key, choices)
    ? asCopy(step.card.meaning)
    : meaningOfStep(step, choices);
}

/** The title of the open line. */
export function titleOfStep(run: ConversationRun, step: ConversationStep): string {
  if (isListening(run))
    return `Listen to ${run.place.part === "stall" ? `the ${seller}` : other.name}.`;
  if (isAskingPrice(run)) return "What is the price?";
  return run.isOpen ? meaningOfStep(step, run.choices) : asCopy(step.card.meaning);
}

/** What stands over the small line, such as "Bee: What do you do?". While it sounds it says what the clip says. */
export function labelBefore(run: ConversationRun, before: ConversationStep): string {
  const isStranger = before.key === "hello" && run.place.part === "learn";
  const partner = run.place.part === "stall" ? "Seller" : isStranger ? other.stranger : other.name;
  const who = before.speaker === "you" ? "You" : partner;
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

/** How many words of a hidden line stand there. */
export function hintsOf(key: StepKey, { showsFirstWord }: Pick<ConversationRun, "showsFirstWord">) {
  return showsFirstWord ? 1 : usualHints(key);
}

/** How many words of a long line stay while the Learner remembers the rest. */
function usualHints(key: StepKey): number {
  if (key === "own-country") return 2;
  return key === "own-work" || key === "nice" ? 1 : 0;
}

/** What stands for the hidden words for a screen reader. */
export function hiddenLine(
  run: Pick<ConversationRun, "showsFirstWord">,
  { key, words }: ConversationStep,
): string {
  const start = words.slice(0, hintsOf(key, run)).map(({ syllables }) => spelled(syllables));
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
  if (isFromMemory(run)) return talkNote(run, step, { isPlaying, voice });
  const isNow = run.isHeard && !isPlaying;
  const listenFirst: Note = isNow ? { now: "Now say it.", text: "" } : { text: "Listen first." };
  switch (key) {
    case "hello":
      return {
        text: `You meet your neighbour. ${
          voice === "male"
            ? `Women usually say ${female}, and men say ${male}.`
            : `Men usually say ${male}, and women say ${female}.`
        } The line and its colour show the tone of each syllable. Another tone can make another word.`,
      };
    case "own-name":
      return run.isOpen
        ? {
            now: "Now say it with your own name.",
            text: "",
            letter: newVowel,
          }
        : {
            text: "Sam is an example. The vowel in Sam is",
            sound: "ɛ",
            after: ". Listen first, then say it aloud or in your head. The microphone is off.",
            letter: newVowel,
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
    default:
      return undefined;
  }
}

/** A note as one text, for a screen reader. */
export function plainNote({ now, text, sound, after = "", letter }: Note): string {
  return [
    now,
    sound === undefined ? text : `${text} ${sound}${after}`,
    letter && `${letter.letter}: ${letter.text}`,
  ]
    .filter(Boolean)
    .join(" ");
}

/** What a screen reader hears once a line has settled: who, English, Sound Spelling and the note. */
export function statusOf(run: ConversationRun, step: ConversationStep, voice: Voice): string {
  if (run.isWriting) return "";
  const note = noteOf(run, step, voice);
  const label = turnLabel(run, step.speaker);
  return [
    `${label}: ${titleOfStep(run, step)}`,
    ...(hidesLetters(run) ? [] : [`${spokenLine(run, step)}.`]),
    ...(note === undefined ? [] : [plainNote(note)]),
    ...(isAsking(run) ? [questionOf(run)] : []),
  ].join(" ");
}

/** What the Learner chooses under a question of Bee, or once the seller named the price. */
export function questionOf(run: Pick<ConversationRun, "place">): string {
  if (!asksOfBee(run)) return `${choosePrice}.`;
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

interface TalkNoteOptions {
  readonly isPlaying: boolean;
  readonly voice: Voice;
}

function talkNote(
  run: ConversationRun,
  step: ConversationStep,
  { isPlaying, voice }: TalkNoteOptions,
): Note | undefined {
  const { isHeard, choices, place } = run;
  const { key, speaker, words } = step;
  if (speaker === "neighbour") return sellerNote(run, step, voice);
  if (isPlaying && key === "own-name") return { text: "Sam is an example." };
  if (isPlaying && gapAt(key, choices) !== undefined) return saysOnly(words);
  if (isPlaying && place.part === "stall") return { text: "Listen and compare." };
  if (isHeard) {
    const help =
      key === "own-to-go"
        ? ` ${politeHelp}`
        : key === "own-ask-price" && voice === "female"
          ? ` ${whyHighPoliteWord(voice, "question")}`
          : "";
    return { text: `Say it once more, or go on.${help}` };
  }
  if (key === "own-name")
    return { text: "Say your name, lips spread for", sound: newVowel.letter, after: "." };
  return { text: tasks[key] ?? "Say it aloud, then press Play." };
}

/** Whether the Learner heard the right price, and why the first line of a woman ends in another polite word. */
function sellerNote(
  { pickedPrice, isHeard }: ConversationRun,
  { key, line, baht }: ConversationStep,
  voice: Voice,
): Note | undefined {
  if (key === "price" && pickedPrice !== undefined)
    return pickedPrice === baht
      ? { now: "Right.", text: "" }
      : { now: "Not quite.", text: `You picked ${pickedPrice} baht.` };
  const reason = highPoliteReason(line);
  if (key !== "wait" || !isHeard || reason === undefined) return undefined;
  return { text: whyHighPoliteWord(voice, reason) };
}

/** Its bar looks like deleted text inside a word, so it stands alone too. The sound intro teaches it again. */
const newVowel: LetterHelp = {
  letter: "ʉ",
  text: "This letter is a vowel. Say “oo” as in “food”, with your lips spread, not round.",
};
/** What stands over the prices. */
export const choosePrice = "Choose the price you hear";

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

const seller = "seller";
const male = politeWords.male.syllable.soundSpelling;
const female = politeWords.female.syllable.soundSpelling;

const politeHelp = `Women usually say ${female}, and men say ${male}.`;

const tasks: Partial<Record<StepKey, string>> = {
  "own-to-go": "Say it aloud, or press Play first.",
  "own-ask-price": "Your tea is ready. Ask the price aloud.",
  "own-hello": "Say hello. Then press Play to check yourself.",
  "ask-name": "Ask for Bee’s name.",
  "own-country": "Say where you are from.",
  "own-work": "Say what you do.",
  nice: "Say that it is nice to meet Bee.",
};
