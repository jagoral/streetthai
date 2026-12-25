import type { ClipPlaybackStatus } from "../../audio/use-clip-playback.ts";
import type { ButtonNames, StepButtons } from "../steps/step-buttons.ts";
import type { GlideWay } from "./step-glide.ts";

/** Where the Learner is in a Build-up, as far as the clip playback does not know it. */
export interface BuildUpRun {
  readonly step: number;
  /** The steps whose clip ended, was stopped, or could not play. */
  readonly heard: ReadonlySet<number>;
  /** A clip that starts when the words stand still, and the button that asked for it. */
  readonly waits: "next" | "play" | undefined;
  /** `held` from the moment a finger takes the words until they stand again in the same step. */
  readonly words: "still" | "gliding" | "held";
  /** How the words come to this step. A new object asks for a new move. */
  readonly move: StepMove;
  /** Which button played last, so the ball flies home to it. */
  readonly player: "main" | "side";
}

export interface StepMove {
  readonly way: GlideWay;
}

export type BuildUpEvent =
  /** A step on by the button Next, which then plays, or in silence by the white arrow or a swipe. */
  | { readonly type: "on"; readonly plays: boolean; readonly way: GlideWay }
  /** A step back, by a stroke at the top or a swipe. */
  | { readonly type: "back"; readonly step: number; readonly way: GlideWay }
  /** A look at the step before or after with an arrow key. The words are there at once. */
  | { readonly type: "looked"; readonly step: number }
  | { readonly type: "asked" }
  | { readonly type: "played" }
  | { readonly type: "stopped" }
  | { readonly type: "ended" }
  | { readonly type: "failed" }
  /** A finger took the words. */
  | { readonly type: "held" }
  | { readonly type: "settled" }
  /** Another voice says the words. */
  | { readonly type: "revoiced" };

export function openRun(step: number, isHeard = false): BuildUpRun {
  return {
    step,
    heard: new Set(isHeard ? [step] : []),
    waits: undefined,
    words: "still",
    move: { way: "at-once" },
    player: "main",
  };
}

export function buildUpRun(run: BuildUpRun, event: BuildUpEvent): BuildUpRun {
  switch (event.type) {
    case "on":
      return {
        ...run,
        step: run.step + 1,
        waits: event.plays ? "next" : undefined,
        words: "gliding",
        move: { way: event.way },
      };
    case "back":
      return {
        ...run,
        step: event.step,
        waits: undefined,
        words: "gliding",
        move: { way: event.way },
      };
    case "looked":
      return {
        ...run,
        step: event.step,
        waits: undefined,
        words: "still",
        move: { way: "at-once" },
      };
    case "asked":
      return { ...run, waits: "play" };
    case "played":
      return { ...run, waits: undefined, player: run.heard.has(run.step) ? "side" : "main" };
    case "stopped":
    case "ended":
    case "failed":
      return { ...run, waits: undefined, heard: new Set([...run.heard, run.step]) };
    case "held":
      return { ...run, words: "held" };
    case "settled":
      return run.words === "still" ? run : { ...run, words: "still" };
    case "revoiced":
      return { ...run, waits: undefined, heard: new Set() };
  }
}

export function buttonsOf(run: BuildUpRun, status: ClipPlaybackStatus): StepButtons {
  const sounds = status === "playing" || run.waits === "play";
  if (run.heard.has(run.step)) return { main: "next", side: sounds ? "stop" : "play" };
  if (sounds) return { main: "stop", side: "next" };
  if (run.waits === "next") return { main: "next", side: "play" };
  return { main: "play", side: "next" };
}

/** Whether Next, the white arrow and Enter work. The finished sentence is seen before anyone leaves it. */
export function canGoOn(run: BuildUpRun, steps: number): boolean {
  return run.step < steps - 1 || run.words === "still";
}

/** Where Next leads: to another step, to a phrase, or back to the Topic as Done. */
export type OnwardTo = "step" | "phrase" | "topic";

/** What the two buttons are called. On the last step Next leaves the Build-up, and says so. */
export function buttonNames({ main, side }: StepButtons, to: OnwardTo): ButtonNames {
  const names = { play: "Play", stop: "Stop" } as const;
  const next = { step: undefined, phrase: "Next phrase", topic: "Done" }[to];
  return {
    main: main === "next" ? (next ?? "Next") : names[main],
    side: side === "next" ? (next ?? "Next, without playing") : names[side],
  };
}
