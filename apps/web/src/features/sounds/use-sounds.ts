import type { SoundIntro, SpokenLine, Voice } from "@streetthai/content";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipsAhead } from "../../audio/use-clips-ahead.ts";
import { useSlower, type SlowerStore } from "../../audio/slower-store.ts";
import type { SoundStart } from "../../audio/sound-start.ts";
import { useClipPlayback, type ClipPlayback } from "../../audio/use-clip-playback.ts";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { createFrameOrder, type FrameOrder } from "../../ride/frame-order.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import {
  guardTime,
  useButtonGuard,
  type ButtonNames,
  type StepButtons,
} from "../steps/step-buttons.ts";
import { previewNote } from "../phrases/stage-cards.tsx";
import { afterTime } from "../price-drill/after-time.ts";
import { soundScreens } from "./sound-screens.ts";
import {
  soundsButtons,
  nearTime,
  openSounds,
  pauseTime,
  repeatTimeOf,
  soundsRun,
  type ScreenWay,
  type SoundsRun,
} from "./sounds-run.ts";

export interface SoundsOptions {
  intro: SoundIntro;
  voice: Voice;
  audio: AudioPlayer;
  slower: SlowerStore;
  motion: RideMotion;
  soundStarts: SoundStart;
  firstScreen: number;
  /** Hears Done. */
  onDone: () => void;
}

/** One word of the intro as its screen plays it. */
export interface SaidWord {
  readonly line: SpokenLine;
  /**
   * For the ball: it is on the word a moment before the clip sounds, until the clip ends. When the Learner is
   * asked to repeat the word, it rests at the end of the line for that time.
   */
  readonly playback: Pick<ClipPlayback, "status" | "clipTime">;
  /** Whether the Learner is to repeat the word now. */
  readonly isToRepeat: boolean;
  /** Another number means that the word is said again from its start. */
  readonly turn: number;
}

/** The Sound Spelling intro as a screen shows it. Every function may be called at any moment. */
export interface Sounds {
  readonly run: SoundsRun;
  /** The words of every screen. */
  readonly screens: readonly (readonly SaidWord[])[];
  readonly buttons: StepButtons;
  readonly names: ButtonNames;
  readonly isLast: boolean;
  /** Whether anything is said, or is about to be. */
  readonly isSaying: boolean;
  /** Whether a screen reader may speak about the screen. A single word does not make it do so again. */
  readonly isQuiet: boolean;
  /** `failed` from a clip that could not play until the next thing is said. */
  readonly status: ClipPlayback["status"];
  /** What to write when a word of the screen has a clip that is not final. */
  readonly note: string | undefined;
  readonly frames: FrameOrder;
  readonly pressStarts: () => void;
  readonly pressMain: () => void;
  readonly pressSide: () => void;
  readonly toggle: () => void;
  /** What the button Next or Done does, or before the screen was heard, the white arrow. */
  readonly goOn: () => void;
  readonly sayOne: (word: number) => void;
  readonly goTo: (screen: number, way: ScreenWay) => void;
  /** A finger took the words. */
  readonly hold: () => void;
  readonly settle: () => void;
}

export function useSounds({
  intro,
  voice,
  audio,
  slower,
  motion,
  soundStarts,
  firstScreen,
  onDone,
}: SoundsOptions): Sounds {
  const [run, send] = useReducer(soundsRun, firstScreen, openSounds);
  const frames = useMemo(() => createFrameOrder(motion), [motion]);
  const lines = useMemo(
    () => intro.map((words) => words.map((word) => word.lines[voice])),
    [intro, voice],
  );
  useClipsAhead(
    audio,
    useMemo(() => lines.flat(), [lines]),
  );
  const { screen, saying } = run;
  const words = lines[screen] ?? [];
  const isLast = screen === lines.length - 1;
  const sounds = saying?.part === "sounds";
  const isSlower = useSlower(slower);
  const playbackRate = isSlower ? slowerRate : 1;
  const clip = words[saying?.word ?? 0]?.clip;
  const playback = useClipPlayback({
    audio,
    url: clip?.url,
    autoPlay: sounds,
    turn: run.turn,
    playbackRate,
    onEnd: () =>
      send({
        type: "said",
        failed: false,
        words: words.length,
        repeatTime:
          soundScreens[screen]?.isRepeated === true && clip?.timing !== undefined
            ? repeatTimeOf(clip.timing.length, playbackRate)
            : undefined,
      }),
  });
  const { status, prepare } = playback;
  const buttons = soundsButtons(run);
  const isGuarded = useButtonGuard(buttons.main, motion);
  const inTheTap = soundStarts === "in-the-tap";

  const lastStatus = useRef(status);
  useEffect(() => {
    const before = lastStatus.current;
    lastStatus.current = status;
    if (!sounds || before !== "playing") return;
    if (status === "failed") send({ type: "said", failed: true, words: words.length });
    if (status === "idle") send({ type: "stopped" });
  }, [sounds, status, words.length]);

  useEffect(() => {
    if (run.waits && (run.isStill || inTheTap)) send({ type: "asked" });
  }, [inTheTap, run.isStill, run.waits]);

  const part = saying?.part;
  const silence = saying?.repeatTime ?? pauseTime;
  useEffect(() => {
    if (part === "pause" || part === "repeat")
      return afterTime(motion, silence - nearTime, () =>
        send({ type: "neared", words: words.length }),
      );
    if (part === "near") return afterTime(motion, nearTime, () => send({ type: "started" }));
    return undefined;
  }, [motion, part, saying?.word, silence, words.length]);

  const isReady = useRested(isLast && run.isStill, motion);
  const beganReady = useRef<boolean | undefined>(undefined);

  const heardNow = useRef<HeardNow>({ line: undefined, clipTime: playback.clipTime });
  useLayoutEffect(() => {
    heardNow.current = {
      line: sounds || part === "repeat" ? words[saying?.word ?? 0] : undefined,
      clipTime: part === "repeat" ? atItsEnd(clip?.timing?.length) : playback.clipTime,
    };
  });
  const clocks = useMemo(
    () =>
      lines.map((screenLines) =>
        screenLines.map(
          (line) => () =>
            heardNow.current.line === line ? heardNow.current.clipTime() : undefined,
        ),
      ),
    [lines],
  );

  function goTo(to: number, way: ScreenWay, plays = false): void {
    if (to < 0 || to >= lines.length) return;
    const url = lines[to]?.[0]?.clip?.url;
    if (saying !== undefined) send({ type: "stopped" });
    if (plays && url !== undefined && !inTheTap) prepare(url);
    else playback.stop();
    send({ type: "went", to, way, plays });
  }

  function stop(): void {
    playback.stop();
    send({ type: "stopped" });
  }

  function goForward(plays: boolean): void {
    const mayEnd = beganReady.current ?? isReady;
    beganReady.current = undefined;
    if (!isLast) goTo(screen + 1, "next", plays);
    else if (mayEnd) onDone();
  }

  function press(button: "play" | "stop" | "next", plays: boolean): void {
    if (button === "next") goForward(plays);
    else if (button === "stop") stop();
    else send({ type: "asked" });
  }

  function byKey(act: () => void): void {
    beganReady.current = isReady;
    act();
  }

  return {
    run,
    screens: lines.map((screenLines, at) =>
      screenLines.map((line, index) => ({
        line,
        playback: {
          status:
            at === screen && saying?.word === index && saying.part !== "pause" ? "playing" : "idle",
          clipTime: clocks[at]?.[index] ?? never,
        },
        isToRepeat: at === screen && saying?.word === index && saying.part === "repeat",
        turn: run.turn,
      })),
    ),
    buttons,
    names: namesOf(buttons, isLast),
    isLast,
    isSaying: saying !== undefined || run.waits,
    isQuiet: saying?.kind !== "list" && !run.waits && run.isStill,
    status: run.hasFailed ? "failed" : status === "failed" ? "idle" : status,
    note: words.map(previewNote).find((note) => note !== undefined),
    frames,
    pressStarts() {
      beganReady.current = isReady;
    },
    pressMain() {
      if (isGuarded && buttons.main !== "play") return;
      press(buttons.main, true);
    },
    pressSide: () => press(buttons.side, false),
    toggle() {
      if (saying === undefined) send({ type: "asked" });
      else stop();
    },
    goOn: () =>
      byKey(() => {
        if (buttons.main !== "next") goForward(false);
        else if (!isGuarded) goForward(true);
      }),
    sayOne(word) {
      if (word >= words.length) return;
      if (saying?.kind === "one" && saying.word === word) stop();
      else send({ type: "tapped", word });
    },
    goTo,
    hold: useCallback(() => {
      playback.stop();
      send({ type: "moved" });
    }, [playback.stop]),
    settle: useCallback(() => send({ type: "still" }), []),
  };
}

/** The clip that sounds, and where it is. */
interface HeardNow {
  readonly line: SpokenLine | undefined;
  readonly clipTime: ClipPlayback["clipTime"];
}

/** Whether something has been so for the time in which Next takes no second press. */
function useRested(isSo: boolean, motion: RideMotion): boolean {
  const [hasRested, setRested] = useState(false);
  useEffect(() => {
    setRested(false);
    return isSo ? afterTime(motion, guardTime, () => setRested(true)) : undefined;
  }, [isSo, motion]);
  return hasRested;
}

function namesOf({ main, side }: StepButtons, isLast: boolean): ButtonNames {
  const names = { play: "Play", stop: "Stop" } as const;
  return {
    main: main === "next" ? (isLast ? "Done" : "Next") : names[main],
    side: side === "next" ? (isLast ? "Done" : "Next, without playing") : names[side],
  };
}

/** The reading of a clip that is over. */
function atItsEnd(length: number | undefined): ClipPlayback["clipTime"] {
  return () => (length === undefined ? undefined : { position: length, length, speed: 0 });
}

const never = () => undefined;
