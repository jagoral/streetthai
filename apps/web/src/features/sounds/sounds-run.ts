import type { StepButtons } from "../steps/step-buttons.ts";

/** Where the Learner is in the Sound Spelling intro, and which word is being said. */
export interface SoundsRun {
  readonly screen: number;
  /** The screens whose words were all said, or stopped. */
  readonly heard: ReadonlySet<number>;
  /** What is being said. `list` goes through all words of the screen, `one` says a single word. */
  readonly saying: Saying | undefined;
  /** Counts the times that something was asked for, so that a word can be said again while it sounds. */
  readonly turn: number;
  /** Whether the words of the screen are to be said as soon as the screen stands still. */
  readonly waits: boolean;
  readonly isStill: boolean;
  /** Whether a word of this run through the list could not play. */
  readonly hasFailed: boolean;
  /** Whether a word of this run sounded. A list without any sound does not count as heard. */
  readonly hasSounded: boolean;
  /** How the screen changes. A new object asks for a new change. */
  readonly change: ScreenChange;
}

export interface Saying {
  readonly kind: "list" | "one";
  readonly word: number;
  /**
   * `repeat` after a word that the Learner is asked to repeat, also after the last one, when the screen
   * already counts as heard. `pause` before the next word of any other
   * list, `near` in the end of both, when the ball comes to the next word.
   */
  readonly part: "repeat" | "pause" | "near" | "sounds";
  /** How long the time to repeat the word is, in ms. */
  readonly repeatTime?: number;
}

export type ScreenWay = "next" | "back" | "swipe" | "at-once";

export interface ScreenChange {
  readonly way: ScreenWay;
}

export type SoundsEvent =
  | { readonly type: "went"; readonly to: number; readonly way: ScreenWay; readonly plays: boolean }
  | { readonly type: "still" }
  /** Play says the whole list, from its first word. */
  | { readonly type: "asked" }
  /** A tap on one word. */
  | { readonly type: "tapped"; readonly word: number }
  | { readonly type: "stopped" }
  /** The clip of the word ended, or could not play. */
  | {
      readonly type: "said";
      readonly failed: boolean;
      readonly words: number;
      /** From `repeatTimeOf`, on a screen that asks the Learner to repeat its words. */
      readonly repeatTime?: number | undefined;
    }
  | { readonly type: "neared"; readonly words: number }
  | { readonly type: "started" }
  /** A finger took the words, which ends what is said. */
  | { readonly type: "moved" };

/** The time between two words that are only listened to, in ms. Slower does not stretch it. */
export const pauseTime = 400;
/** How long before a word the ball comes in, in ms. */
export const nearTime = 120;

export function openSounds(screen: number): SoundsRun {
  return {
    screen,
    heard: new Set(),
    saying: undefined,
    turn: 0,
    waits: false,
    isStill: true,
    hasFailed: false,
    hasSounded: false,
    change: { way: "at-once" },
  };
}

export function soundsRun(run: SoundsRun, event: SoundsEvent): SoundsRun {
  const { saying } = run;
  switch (event.type) {
    case "went":
      return {
        ...run,
        screen: event.to,
        saying: undefined,
        waits: event.plays,
        isStill: event.way === "at-once",
        hasFailed: false,
        change: { way: event.way },
      };
    case "moved":
      return {
        ...run,
        saying: undefined,
        waits: false,
        isStill: false,
        heard: saying?.kind === "list" ? withHeard(run) : run.heard,
      };
    case "still":
      return run.isStill ? run : { ...run, isStill: true };
    case "asked":
      return {
        ...run,
        saying: { kind: "list", word: 0, part: "sounds" },
        hasSounded: false,
        turn: run.turn + 1,
        waits: false,
        hasFailed: false,
      };
    case "tapped":
      return {
        ...run,
        saying: { kind: "one", word: event.word, part: "sounds" },
        turn: run.turn + 1,
        waits: false,
        hasFailed: false,
      };
    case "stopped":
      return {
        ...run,
        saying: undefined,
        waits: false,
        heard: saying?.kind === "one" ? run.heard : withHeard(run),
      };
    case "said": {
      if (saying === undefined) return run;
      const hasFailed = run.hasFailed || event.failed;
      if (saying.kind === "one") return { ...run, saying: undefined, hasFailed };
      const hasSounded = run.hasSounded || !event.failed;
      const isLast = saying.word + 1 >= event.words;
      const heard = isLast && hasSounded ? withHeard(run) : run.heard;
      const next = { ...run, hasFailed, hasSounded, heard };
      const { repeatTime } = event;
      if (repeatTime !== undefined && !event.failed)
        return { ...next, saying: { ...saying, part: "repeat", repeatTime } };
      if (isLast) return { ...next, saying: undefined };
      return { ...next, saying: { kind: "list", word: saying.word + 1, part: "pause" } };
    }
    case "neared":
      if (saying?.part === "pause") return { ...run, saying: { ...saying, part: "near" } };
      if (saying?.part !== "repeat") return run;
      if (saying.word + 1 >= event.words) return { ...run, saying: undefined };
      return { ...run, saying: { kind: "list", word: saying.word + 1, part: "near" } };
    case "started":
      return saying === undefined ? run : { ...run, saying: { ...saying, part: "sounds" } };
  }
}

/**
 * The time in which the Learner repeats a word, in ms: as long as the word took, and 0.8 s to begin. After a
 * slower word it is longer, because a Learner says a word at the speed at which they heard it.
 */
export function repeatTimeOf(clipSeconds: number, playbackRate: number): number {
  return (clipSeconds / playbackRate) * 1000 + timeToBegin;
}

/** What the two buttons do. A single word that is said can be stopped, and does not count as the list. */
export function soundsButtons({ screen, heard, saying, waits }: SoundsRun): StepButtons {
  const sounds = saying !== undefined;
  if (heard.has(screen)) return { main: "next", side: sounds ? "stop" : "play" };
  if (sounds) return { main: "stop", side: "next" };
  if (waits) return { main: "next", side: "play" };
  return { main: "play", side: "next" };
}

const timeToBegin = 800;

function withHeard({ heard, screen }: SoundsRun): ReadonlySet<number> {
  return new Set([...heard, screen]);
}
