import type { Speaker, Told, ToldVoice } from "@streetthai/talk";
import { directions } from "./stage-directions.ts";

/** The sentences of a story screen: some small ones, the large one, and what follows from it. */
export interface StoryWords {
  readonly over: string | undefined;
  readonly large: string | undefined;
  readonly after: readonly string[];
  /** Facts about Thailand, which are no part of the story. */
  readonly notes: readonly string[];
}

export function sentencesOf(told: readonly Told[]): readonly string[] {
  return told.flatMap((one) => (one.is === "sentence" && !one.isNote ? [one.text] : []));
}

export function voicesOf(told: readonly Told[]): readonly ToldVoice[] {
  return told.filter((one) => one.is === "voice");
}

/** One or two sentences begin large. Of three or more the first one only says where things are. */
export function storyWords(told: readonly Told[]): StoryWords {
  const all = sentencesOf(told);
  const notes = told.flatMap((one) => (one.is === "sentence" && one.isNote ? [one.text] : []));
  const marked = all.findIndex((text) => directions[text]?.isLarge);
  const at = marked >= 0 ? marked : all.length > 2 ? 1 : 0;
  const over = all.slice(0, at).join(" ");
  return {
    over: over === "" ? undefined : over,
    large: all[at] ?? notes[0],
    after: all.slice(at + 1),
    notes: all[at] === undefined ? notes.slice(1) : notes,
  };
}

export interface Asked {
  readonly to?: Speaker;
  readonly asks?: string;
  /** The English of the line. */
  readonly meaning: string;
  /** The English stands there. Otherwise the Learner finds out themselves what to say. */
  readonly isShown: boolean;
  /** Nothing else on the screen says who it is. */
  readonly isAlone: boolean;
}

/** "Tell her:" before the line, or "What do you ask her?" in its place. */
export function askedOf({ to, asks, meaning, isShown, isAlone }: Asked): string {
  if (asks !== undefined && asks.endsWith(isShown ? ":" : "?")) return asks;
  const verb = verbFor(meaning);
  const whom = to === undefined ? undefined : isShown && isAlone ? inSentence(to.name) : to.pronoun;
  if (isShown) return whom === undefined ? "Say:" : `${startingLarge(verb)} ${whom}:`;
  return whom === undefined ? "What do you say?" : `What do you ${verb} ${whom}?`;
}

/** Puts what the Learner is asked behind the situation. A script that already ends on "Ask her." says it once. */
export function withAsked(told: string, asked: string): string {
  return `${told.replace(/\s*\b(Ask|Tell) (her|him)\.$/, "")} ${asked}`.trim();
}

/** "Listen first, then tell Ploy:" */
export function listenFirst({ to, meaning, isAlone }: Omit<Asked, "isShown" | "asks">): string {
  if (to === undefined) return "Listen first, then say it:";
  return `Listen first, then ${verbFor(meaning)} ${isAlone ? inSentence(to.name) : to.pronoun}:`;
}

/** What the two words that differ stand under. A plate was brought, and everything else was only said. */
export function labelsOfPair({ pronoun }: Pick<Speaker, "pronoun">, isPlate: boolean) {
  const who = pronoun === "her" ? "She" : "He";
  return isPlate
    ? { theirs: `${who} brought`, own: "You ordered" }
    : { theirs: `${who} said`, own: "You meant" };
}

export function inSentence(name: string): string {
  return name.replace(/^(The|Your|A|Somebody)\b/, (word) => word.toLowerCase());
}

function verbFor(meaning: string): "ask" | "tell" {
  return meaning.endsWith("?") ? "ask" : "tell";
}

function startingLarge(words: string): string {
  return `${words.slice(0, 1).toUpperCase()}${words.slice(1)}`;
}
