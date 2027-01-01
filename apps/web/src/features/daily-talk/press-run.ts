import type { SpokenLine } from "@streetthai/content";

/** What the round button tells. Every `began` is followed by exactly one of the others. */
export type SayEvent =
  /** The Learner pressed and speaks now: stop every sound. */
  | { readonly type: "began" }
  /** The turn is over after `ms`. Holding, and tapping twice, give the same. */
  | { readonly type: "said"; readonly ms: number }
  /** The turn was too short to hold the line, for the first time. The button is ready again. */
  | { readonly type: "tooShort" }
  /** It was too short once more, so the talk goes on and the line counts as not said. */
  | { readonly type: "unsaid" }
  /** Nobody ended the turn, or the phone did. The button is ready again, and nothing counts. */
  | { readonly type: "readyAgain" };

/** `press` is a tap that has no finger, as of a key or a screen reader. `stop` comes from the phone. */
export type PressAction = "down" | "up" | "press" | "stop" | "frame";

export type PressRun =
  | { readonly type: "ready" }
  /** `pressedAt` is when the finger that is still down came down. */
  | {
      readonly type: "speaking";
      readonly since: number;
      readonly pressedAt: number | undefined;
    };

export interface PressMoment {
  readonly action: PressAction;
  /** In ms. */
  readonly now: number;
  readonly speech: Speech;
  readonly wasTooShort: boolean;
}

export interface PressStep {
  readonly run: PressRun;
  readonly event?: SayEvent;
}

/** How long a line takes to say. */
export interface Speech {
  readonly ms: number;
  readonly isOneSyllable: boolean;
}

export const readyRun: PressRun = { type: "ready" };

export function speechOf({ syllables, clip }: SpokenLine): Speech {
  const seconds = clip?.timing?.length;
  return {
    ms: seconds === undefined ? syllables.length * typicalSyllable : Math.round(seconds * 1000),
    isOneSyllable: syllables.length === 1,
  };
}

/** What one press, release or moment makes of a turn. */
export function pressRun(run: PressRun, moment: PressMoment): PressStep {
  const { action, now, speech } = moment;
  if (run.type === "ready") {
    if (action !== "down" && action !== "press") return { run };
    const pressedAt = action === "down" ? now : undefined;
    return { run: { type: "speaking", since: now, pressedAt }, event: { type: "began" } };
  }
  const spoken = now - run.since;
  switch (action) {
    case "stop":
      return { run: readyRun, event: { type: "readyAgain" } };
    case "frame":
      return spoken < longestTurn ? { run } : { run: readyRun, event: { type: "readyAgain" } };
    case "up": {
      if (run.pressedAt === undefined) return { run };
      if (now - run.pressedAt < leastOf(speech)) return { run: { ...run, pressedAt: undefined } };
      return { run: readyRun, event: { type: "said", ms: spoken } };
    }
    case "down":
    case "press":
      if (spoken < tremble) {
        return { run: { ...run, pressedAt: action === "down" ? now : undefined } };
      }
      return { run: readyRun, event: endOf(spoken, moment) };
  }
}

function endOf(ms: number, { speech, wasTooShort }: PressMoment): SayEvent {
  if (ms >= leastOf(speech)) return { type: "said", ms };
  return { type: wasTooShort ? "unsaid" : "tooShort" };
}

function leastOf({ ms, isOneSyllable }: Speech): number {
  return isOneSyllable ? leastSyllable : ms / 2;
}

const leastSyllable = 150;
/** Two taps within this time are one, because a hand can tremble. */
const tremble = 500;
const longestTurn = 20_000;
const typicalSyllable = 350;
