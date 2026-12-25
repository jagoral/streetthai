import type { LoadedBuildUp, Voice, WordLine } from "@streetthai/content";
import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useSlower, type SlowerStore } from "../../audio/slower-store.ts";
import type { SoundStart } from "../../audio/sound-start.ts";
import { useClipPlayback, type ClipPlayback } from "../../audio/use-clip-playback.ts";
import { useClipsAhead } from "../../audio/use-clips-ahead.ts";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { createFrameOrder, type FrameOrder } from "../../ride/frame-order.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide, type BallRide } from "../../ride/use-ball-ride.ts";
import { afterTime } from "../price-drill/after-time.ts";
import {
  buildUpRun,
  buttonsOf,
  canGoOn,
  guardTime,
  openRun,
  type BuildUpButtons,
  type BuildUpRun,
} from "./build-up-run.ts";
import { followWords, type BuildUpWords } from "./step-words.ts";

export interface BuildUpOptions {
  buildUp: LoadedBuildUp;
  voice: Voice;
  audio: AudioPlayer;
  slower: SlowerStore;
  motion: RideMotion;
  soundStarts: SoundStart;
  firstStep: number;
  /** Whether the first step shown was heard before, as on the way back from the replies. */
  isHeard: boolean;
  /** Hears Next on the last step. */
  onDone: () => void;
}

/** A Build-up as a screen shows it. Every function may be called at any moment. */
export interface BuildUp {
  readonly run: BuildUpRun;
  readonly words: BuildUpWords;
  readonly line: WordLine;
  readonly buttons: BuildUpButtons;
  readonly playback: ClipPlayback;
  readonly ride: BallRide;
  readonly frames: FrameOrder;
  /**
   * What a press of the large button and of the small one beside it does. The large Next brings a step that
   * plays by itself, and the small one a step that is silent.
   */
  readonly pressMain: () => void;
  readonly pressSide: () => void;
  readonly play: () => void;
  readonly stop: () => void;
  /** Goes back to a step by a stroke at the top. */
  readonly backTo: (step: number) => void;
  /** Shows the step before or after at once and in silence. */
  readonly lookAt: (step: number) => void;
  readonly swipeTo: (step: number) => void;
  /** A finger took the words, or let them go again. */
  readonly hold: () => void;
  /** The words stand in their places. */
  readonly settle: () => void;
}

/** Steps through a Build-up: one clip, one ball, and the buttons that both agree with. */
export function useBuildUp({
  buildUp,
  voice,
  audio,
  slower,
  motion,
  soundStarts,
  firstStep,
  isHeard,
  onDone,
}: BuildUpOptions): BuildUp {
  const { steps } = buildUp;
  const [run, send] = useReducer(buildUpRun, undefined, () => openRun(firstStep, isHeard));
  const words = useMemo(() => followWords(steps, voice), [steps, voice]);
  const frames = useMemo(() => createFrameOrder(motion), [motion]);
  const line = steps[run.step]?.lines[voice] ?? noLine;
  const lines = useMemo(() => steps.map((step) => step.lines[voice]), [steps, voice]);
  useClipsAhead(audio, lines);
  const isSlower = useSlower(slower);
  const playback = useClipPlayback({
    audio,
    url: line.clip?.url,
    playbackRate: isSlower ? slowerRate : 1,
    onEnd: () => send({ type: "ended" }),
  });
  const { status, toggle, prepare } = playback;
  const sounds = status === "playing";
  const ride = useBallRide({
    playback: sounds && run.words === "gliding" ? { ...playback, status: "idle" } : playback,
    line,
    motion: frames.after,
    carry: audio,
  });
  const buttons = buttonsOf(run, status);
  const isLast = run.step === steps.length - 1;

  const start = useCallback(() => {
    send({ type: "played" });
    toggle();
  }, [toggle]);

  useEffect(() => {
    if (status === "failed") send({ type: "failed" });
  }, [status]);

  const spokenVoice = useRef(voice);
  useLayoutEffect(() => {
    if (spokenVoice.current === voice) return;
    spokenVoice.current = voice;
    send({ type: "revoiced" });
  }, [voice]);

  const main = useRef(buttons.main);
  useLayoutEffect(() => {
    const before = main.current;
    main.current = buttons.main;
    if (before === buttons.main) return;
    if (before === "play" || buttons.main === "play") {
      send({ type: "released" });
      return;
    }
    send({ type: "guarded" });
    return afterTime(motion, guardTime, () => send({ type: "released" }));
  }, [buttons.main, motion]);

  const inTheTap = soundStarts === "in-the-tap";
  const waitsToPlay =
    run.waits !== undefined && (run.words === "still" || (run.waits === "next" && inTheTap));
  useEffect(() => {
    if (waitsToPlay) start();
  }, [start, waitsToPlay]);

  function silence(): void {
    if (sounds) send({ type: "stopped" });
    playback.stop();
  }

  function goOn(plays: boolean): void {
    if (!canGoOn(run, steps.length)) return;
    if (isLast) {
      onDone();
      return;
    }
    const url = steps[run.step + 1]?.lines[voice].clip?.url;
    if (sounds) send({ type: "stopped" });
    if (plays && url !== undefined && !inTheTap) prepare(url);
    else playback.stop();
    send({
      type: "on",
      plays: plays && url !== undefined,
      way: plays && inTheTap ? "sounding" : "next",
    });
  }

  function play(): void {
    if (run.words === "still") start();
    else {
      prepare();
      send({ type: "asked" });
    }
  }

  function stop(): void {
    playback.stop();
    send({ type: "stopped" });
  }

  return {
    run,
    words,
    line,
    buttons,
    playback,
    ride,
    frames,
    pressMain() {
      if (run.isGuarded && buttons.main !== "play") return;
      if (buttons.main === "next") goOn(true);
      else if (buttons.main === "stop") stop();
      else play();
    },
    pressSide() {
      if (buttons.side === "next") goOn(false);
      else if (buttons.side === "stop") stop();
      else play();
    },
    play,
    stop,
    backTo(step) {
      silence();
      send({ type: "back", step, way: "back" });
    },
    lookAt(step) {
      if (step < 0 || step >= steps.length) return;
      silence();
      send({ type: "looked", step });
    },
    swipeTo(step) {
      silence();
      send(
        step > run.step
          ? { type: "on", plays: false, way: "swipe" }
          : { type: "back", step, way: "swipe" },
      );
    },
    hold: useCallback(() => send({ type: "held" }), []),
    settle: useCallback(() => send({ type: "settled" }), []),
  };
}

const noLine: WordLine = { thai: "", syllables: [] };
