import type { StepButtons } from "../steps/step-buttons.ts";
import {
  endPages,
  gapAt,
  keysOf,
  speakerOf,
  stopsAtGap,
  talkParts,
  type Choices,
  type EndPage,
  type Part,
  type StepKey,
} from "./conversation-steps.ts";

/** What the page shows: a line, the Learner's own lines, or the same page after Talk with Bee. */
export type Place = { readonly part: Part; readonly key: StepKey } | { readonly part: EndPage };

/** Where the Learner is in the first conversation, and what is said. */
export interface ConversationRun {
  readonly place: Place;
  readonly choices: Choices;
  /** Whether the line was heard, or passed on the way back. */
  readonly isHeard: boolean;
  /** Whether the word of the recording gave way to the Learner's own. */
  readonly isOpen: boolean;
  /** Whether the hidden words of a line in Talk with Bee were asked for. */
  readonly showsWords: boolean;
  /** Whether the first of the hidden words was asked for, as at the stall. */
  readonly showsFirstWord: boolean;
  /** The price in baht that the Learner picked for what the seller said. */
  readonly pickedPrice: number | undefined;
  /** Counts the talks at the stall, where each one has the next price. */
  readonly round: number;
  readonly isWriting: boolean;
  /** Whether the second list of countries is open. */
  readonly showsMoreCountries: boolean;
  readonly saying: Saying | undefined;
  /** Counts the times that something was asked for, so that a line can be said again while it sounds. */
  readonly turn: number;
  readonly hasFailed: boolean;
  /** Whether "Nice to meet you" was once said with its pause. */
  readonly hasPaused: boolean;
  /** How the page changes. A new object asks for a new change. */
  readonly change: Change;
}

export interface Saying {
  /** `line`: the large line. `before`: the small one over it. A number: a row of the Learner's lines. */
  readonly what: "line" | "before" | number;
  /** `waits` until the ball is at the start of the line. The small line has no ball and sounds at once. */
  readonly part: "waits" | "sounds";
  /** Whether Slower asked for it. The next clip has its real speed again. */
  readonly isSlow?: boolean;
}

export interface Change {
  /** `stay` changes nothing about where the Learner is, `back` leads to an earlier line. */
  readonly way: "at-once" | "next" | "back" | "stay";
  /** Whether Next took the word of the recording away, and not the end of the clip. */
  readonly isPassed?: boolean;
}

export type ConversationEvent =
  | { readonly type: "next" | "back" }
  /** Play, or Stop while the line is said. */
  | { readonly type: "pressed" }
  /** Slower: says the line slowly from its beginning, or at its real speed again while it sounds slowly. */
  | { readonly type: "slowed"; readonly isSlow: boolean }
  /** A tap on the small line or on one of the Learner's lines. */
  | { readonly type: "tapped"; readonly what: "before" | number }
  /** The ball is at the start of the line that waits. */
  | { readonly type: "landed" }
  | { readonly type: "said"; readonly failed: boolean }
  | { readonly type: "stopped" }
  /** "Another country" opens the second list of countries. */
  | { readonly type: "showed-countries" }
  | { readonly type: "chose-country"; readonly country: string }
  | { readonly type: "chose-occupation"; readonly occupation: string }
  /** The clip has waited after the first word of the longest line. */
  | { readonly type: "paused" }
  | { readonly type: "picked-price"; readonly baht: number }
  /** The seller names another price, after a wrong pick. */
  | { readonly type: "tried-another-price" }
  | { readonly type: "showed-first-word" }
  | { readonly type: "showed-words" }
  | { readonly type: "hid-words" }
  | { readonly type: "writes" | "cancelled" }
  /** The Learner wrote their name, or their country. `country` is the one with a line that they wrote. */
  | { readonly type: "wrote"; readonly text: string; readonly country?: string | undefined }
  | { readonly type: "talks" }
  /** The browser went to another line, as with the Back button of a phone. */
  | { readonly type: "returned"; readonly place: Place; readonly isShown: boolean };

/** Opens the conversation in silence, or with the voice of the neighbour when Start has just been pressed. */
export function openConversation(
  place: Place,
  choices: Choices,
  isGreeted = false,
  round = 0,
): ConversationRun {
  const isTakenBack = "key" in place && !keysOf(place.part, choices).includes(place.key);
  const run = arrived({
    place: isTakenBack && place.part === "talk" ? { part: "talk", key: "nice" } : place,
    choices,
    isHeard: false,
    isOpen: false,
    showsWords: false,
    showsFirstWord: false,
    pickedPrice: undefined,
    isWriting: false,
    round,
    showsMoreCountries: false,
    saying: undefined,
    turn: 0,
    hasFailed: false,
    hasPaused: false,
    change: { way: "at-once" },
  });
  const key = keyOf(run);
  if (!isGreeted || key === undefined || speakerOf(key) !== "neighbour") return run;
  return { ...run, turn: 1, saying: { what: "line", part: "waits" } };
}

export function conversationRun(run: ConversationRun, event: ConversationEvent): ConversationRun {
  const { choices, saying } = run;
  switch (event.type) {
    case "next": {
      if (isAsking(run) || run.isWriting) return run;
      if (opensFirst(run)) return { ...opened(run), change: { way: "stay", isPassed: true } };
      return went(run, nextPlace(run), "next");
    }
    case "back": {
      if (hasInnerPage(run)) return stayed({ ...run, isWriting: false, showsMoreCountries: false });
      if (choices.occupation === "none" && run.place.part === "learn" && keyOf(run) === "nice")
        return went(run, { part: "learn", key: "ask-work" }, "back");
      return went(run, placeBefore(run), "back");
    }
    case "returned":
      return isSamePlace(event.place, run.place) ? run : went(run, event.place, "back");
    case "pressed":
      return saying?.what === "line" ? stopped(run) : started(run, false);
    case "slowed":
      if (event.isSlow) return started(run, true);
      return isSlowed(run) && saying !== undefined
        ? { ...run, saying: { ...saying, isSlow: false } }
        : run;
    case "tapped":
      if (saying?.what === event.what) return stopped(run);
      return {
        ...run,
        hasFailed: false,
        turn: run.turn + 1,
        saying: { what: event.what, part: event.what === "before" ? "sounds" : "waits" },
      };
    case "landed":
      return saying?.part === "waits" ? { ...run, saying: { ...saying, part: "sounds" } } : run;
    case "said":
      if (saying === undefined) return run;
      if (saying.what !== "line")
        return { ...run, saying: undefined, hasFailed: run.hasFailed || event.failed };
      if (event.failed) return stayed({ ...run, saying: undefined, hasFailed: true });
      return ended(run);
    case "stopped":
      if (saying === undefined) return run;
      if (saying.what !== "line") return { ...run, saying: undefined };
      return stayed({ ...run, saying: undefined });
    case "paused":
      return { ...run, hasPaused: true };
    case "showed-countries":
      return keyOf(run) === "ask-country" ? stayed({ ...run, showsMoreCountries: true }) : run;
    case "chose-country":
      return chose(run, "ask-country", { ...choices, country: event.country });
    case "chose-occupation":
      return chose(run, "ask-work", { ...choices, occupation: event.occupation });
    case "picked-price":
      return isAskingPrice(run) && hasHeardPrice(run)
        ? stayed({ ...run, saying: undefined, isHeard: true, pickedPrice: event.baht })
        : run;
    case "tried-another-price":
      return run.pickedPrice === undefined
        ? run
        : started({ ...run, pickedPrice: undefined, isHeard: false, round: run.round + 1 }, false);
    case "showed-first-word":
      return stayed({ ...run, showsFirstWord: true });
    case "showed-words":
      return stayed({ ...run, showsWords: true });
    case "hid-words":
      return stayed({ ...run, showsWords: false, showsFirstWord: false, isHeard: false });
    case "writes":
      return stayed({ ...run, saying: undefined, isWriting: true });
    case "cancelled":
      return stayed({ ...run, isWriting: false });
    case "wrote":
      return wrote(run, event.text.trim(), event.country);
    case "talks":
      return "key" in run.place
        ? run
        : went({ ...run, round: run.round + 1 }, startOf(endPages[run.place.part].next), "next");
  }
}

/** Whether the large line is said slowly now. */
export function isSlowed({ saying }: Pick<ConversationRun, "saying">): boolean {
  return saying?.isSlow === true;
}

/** What the buttons are. In Talk with Bee the Learner goes on when they like, also without a sound. */
export function conversationButtons(run: ConversationRun): StepButtons {
  const isSaid = run.saying?.what === "line";
  return {
    main: isSaid ? "stop" : "play",
    isReady: !isSaid && (run.isHeard || run.isOpen || isFromMemory(run)),
  };
}

/** Whether the Learner has to choose before they can go on. */
export function isAsking(run: Pick<ConversationRun, "place" | "pickedPrice">): boolean {
  return asksOfBee(run) || isAskingPrice(run);
}

/** Whether Bee waits for the Learner to choose an answer. */
export function asksOfBee({ place }: Pick<ConversationRun, "place">): boolean {
  return place.part === "learn" && (place.key === "ask-country" || place.key === "ask-work");
}

/** Whether the Learner still has to pick the price that the seller says. */
export function isAskingPrice({
  place,
  pickedPrice,
}: Pick<ConversationRun, "place" | "pickedPrice">): boolean {
  return place.part === "stall" && place.key === "price" && pickedPrice === undefined;
}

/** Whether the price may be picked: it was heard once, or its recording did not load. */
export function hasHeardPrice({ isHeard, hasFailed }: ConversationRun): boolean {
  return isHeard || hasFailed;
}

/** Whether something stands over the open line that Back closes, without leaving the line. */
export function hasInnerPage({
  isWriting,
  showsMoreCountries,
}: Pick<ConversationRun, "isWriting" | "showsMoreCountries">): boolean {
  return isWriting || showsMoreCountries;
}

/** Whether the Learner says their lines from memory. */
export function isFromMemory({ place }: Pick<ConversationRun, "place">): boolean {
  return "key" in place && talkParts[place.part].isFromMemory;
}

/** Whether nothing of the talk stands before this place. */
export function isFirstPlace(place: Place): boolean {
  if (!("key" in place)) return false;
  const { first, before } = talkParts[place.part];
  return before === undefined && place.key === first;
}

/** Whether the Learner has to remember the words of the line. */
export function hidesWords(run: ConversationRun): boolean {
  const key = keyOf(run);
  return (
    isFromMemory(run) &&
    key !== undefined &&
    speakerOf(key) === "you" &&
    !run.showsWords &&
    !run.isHeard &&
    run.saying?.what !== "line"
  );
}

/** Whether the words of the line are not on the page, because the Learner remembers them or listens for the price. */
export function hidesLetters(run: ConversationRun): boolean {
  return hidesWords(run) || isAskingPrice(run);
}

/** Whether the words of the Learner's line stand there and can be hidden again. */
export function canHideWords(run: ConversationRun): boolean {
  if (!("key" in run.place) || talkParts[run.place.part].hidesAgain !== true) return false;
  return speakerOf(run.place.key) === "you" && !hidesWords(run) && run.saying?.what !== "line";
}

/** Whether the meaning of what Bee says still waits for the end of the clip, in Talk with Bee. */
export function isListening(run: ConversationRun): boolean {
  const key = keyOf(run);
  return (
    isFromMemory(run) &&
    key !== undefined &&
    speakerOf(key) === "neighbour" &&
    run.saying?.what === "line"
  );
}

export function keyOf({ place }: Pick<ConversationRun, "place">): StepKey | undefined {
  return "key" in place ? place.key : undefined;
}

/** The line that was said before this one, also the last one of the part before. */
export function keyBefore({
  place,
  choices,
}: Pick<ConversationRun, "place" | "choices">): StepKey | undefined {
  if (!("key" in place)) return undefined;
  const keys = keysOf(place.part, choices);
  const before = keys[keys.indexOf(place.key) - 1];
  return before ?? (place.part === "learn" ? "own-hello" : undefined);
}

/** Every place in the order of the addresses, whatever the Learner chose. */
export const places: readonly Place[] = [
  ...placesOf("learn", { occupation: undefined }),
  { part: "lines" },
  ...placesOf("talk", { occupation: undefined }),
  { part: "done" },
];

export function isSamePlace(one: Place, other: Place): boolean {
  if (one.part !== other.part) return false;
  return !("key" in one) || !("key" in other) || one.key === other.key;
}

function placesOf(part: Part, choices: Pick<Choices, "occupation">): readonly Place[] {
  return keysOf(part, choices).map((key) => ({ part, key }));
}

/** Whether the line of the recording has not yet given way to the Learner's own word. */
function opensFirst(run: ConversationRun): boolean {
  const key = keyOf(run);
  if (key === undefined || isFromMemory(run) || run.isOpen) return false;
  return gapAt(key, run.choices) !== undefined;
}

function opened(run: ConversationRun): ConversationRun {
  return stayed({ ...run, saying: undefined, isOpen: true, isHeard: true, hasFailed: false });
}

function started(run: ConversationRun, isSlow: boolean): ConversationRun {
  return stayed({
    ...run,
    isHeard: isAskingPrice(run) && hasHeardPrice(run),
    isOpen: keepsGap(run),
    hasFailed: false,
    turn: run.turn + 1,
    saying: { what: "line", part: "waits", ...(isSlow && { isSlow }) },
  });
}

function ended(run: ConversationRun): ConversationRun {
  const key = keyOf(run);
  if (key !== undefined && gapAt(key, run.choices) !== undefined) return opened(run);
  return stayed({ ...run, saying: undefined, isHeard: true });
}

function stopped(run: ConversationRun): ConversationRun {
  if (run.saying?.what !== "line") return { ...run, saying: undefined };
  return ended(run);
}

function stayed(run: ConversationRun): ConversationRun {
  return { ...run, change: { way: "stay" } };
}

function chose(run: ConversationRun, key: StepKey, choices: Choices): ConversationRun {
  if (!isAsking(run) || keyOf(run) !== key) return run;
  const next = { ...run, choices };
  if (choices.occupation === "none" && key === "ask-work")
    return went(next, { part: "learn", key: "nice" }, "next");
  const answered = went(next, nextPlace(next), "next");
  return keepsGap(answered) ? { ...answered, isWriting: true } : answered;
}

function wrote(run: ConversationRun, text: string, country: string | undefined): ConversationRun {
  const { choices } = run;
  const written = { ...run, isWriting: false };
  if (keyOf(run) !== "own-country")
    return stayed({ ...written, choices: { ...choices, name: text } });
  if (country === undefined)
    return stayed({ ...written, choices: { ...choices, ownCountry: text } });
  return stayed({ ...written, isOpen: false, isHeard: false, choices: { ...choices, country } });
}

/** Whether the gap stays open also while the line is said. */
function keepsGap(run: ConversationRun): boolean {
  const key = keyOf(run);
  return key !== undefined && stopsAtGap(key, run.choices);
}

function nextPlace({ place, choices }: ConversationRun): Place | undefined {
  if (!("key" in place)) return undefined;
  const { part, key } = place;
  const next = keysOf(part, choices)[keysOf(part, choices).indexOf(key) + 1];
  if (next !== undefined) return { part, key: next };
  return { part: talkParts[part].end };
}

function placeBefore({ place, choices }: ConversationRun): Place | undefined {
  if (!("key" in place)) {
    return placesOf(endPages[place.part].after, choices).at(-1);
  }
  const { part, key } = place;
  const before = keysOf(part, choices)[keysOf(part, choices).indexOf(key) - 1];
  if (before !== undefined) return { part, key: before };
  const page = talkParts[part].before;
  return page && { part: page };
}

function startOf(part: Part): Place {
  return { part, key: talkParts[part].first };
}

function went(run: ConversationRun, to: Place | undefined, way: "next" | "back"): ConversationRun {
  if (to === undefined) return run;
  return arrived({
    ...run,
    place: to,
    isHeard: way === "back",
    isOpen: false,
    showsWords: false,
    showsFirstWord: false,
    pickedPrice: undefined,
    isWriting: false,
    showsMoreCountries: false,
    hasFailed: false,
    turn: run.turn + 1,
    saying: undefined,
    change: { way },
  });
}

/** What a line does as it comes: the neighbour speaks, and a line from memory has its gap open. */
function arrived(run: ConversationRun): ConversationRun {
  const key = keyOf(run);
  if (key === undefined) return run;
  if (isAsking(run) && key === "ask-work" && run.choices.occupation === "none")
    return arrived({ ...run, choices: { ...run.choices, occupation: undefined } });
  const speaks = run.change.way === "next" && speakerOf(key) === "neighbour";
  const hasGap = gapAt(key, run.choices) !== undefined;
  return {
    ...run,
    isOpen: hasGap && (isFromMemory(run) || run.change.way === "back" || keepsGap(run)),
    ...(speaks && { saying: { what: "line", part: "waits" } }),
  };
}
