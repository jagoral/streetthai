import type { SpokenLine, Voice } from "@streetthai/content";
import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { SlowerStore } from "../../audio/slower-store.ts";
import type { SoundStart } from "../../audio/sound-start.ts";
import { useClipPlayback, type ClipPlayback } from "../../audio/use-clip-playback.ts";
import { useClipsAhead } from "../../audio/use-clips-ahead.ts";
import { slowerRate } from "../../components/slower-toggle.tsx";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { afterTime } from "../price-drill/after-time.ts";
import {
  namesOf,
  playTapTime,
  useLastTap,
  useNextGuard,
  type ButtonNames,
  type StepButtons,
} from "../steps/step-buttons.ts";
import { keysOf, type Choices, type Place } from "./conversation-places.ts";
import {
  conversationButtons,
  conversationRun,
  hasInnerPage,
  isAsking,
  isFirstPlace,
  isSlowed,
  keyBefore,
  keyOf,
  openConversation,
  type ConversationEvent,
  type ConversationRun,
  type Saying,
} from "./conversation-run.ts";
import {
  endPages,
  gapAt,
  knownChoices,
  ownKeys,
  stepOf,
  stopsAtGap,
  type ConversationStep,
  type TalkLines,
} from "./conversation-steps.ts";

export interface ConversationOptions {
  conversation: TalkLines;
  voice: Voice;
  audio: AudioPlayer;
  motion: RideMotion;
  soundStarts: SoundStart;
  firstPlace: Place;
  firstChoices: Choices;
  /** Which of the prices the seller names first. */
  firstRound: number;
  /** Whether the neighbour says the first line at once. */
  isGreeted: boolean;
  /** Whether Back leaves from the page with the lines. */
  leavesFromLines: boolean;
  /** Hears what the Learner said about themselves, to keep it on the device. */
  onChoices: (choices: Choices) => void;
  /** Goes to the line before in the history of the browser, and returns whether there is one. */
  onStepBack: () => boolean;
  /** Hears Back on the first line, or on the page with the lines. */
  onLeave: () => void;
  /** Hears every tap and every end of a clip, just before the page changes. */
  onBefore: () => void;
}

/** The first conversation as a page shows it. Every function may be called at any moment. */
export interface Conversation {
  readonly run: ConversationRun;
  /** The open line, and `undefined` on a page with the Learner's lines. */
  readonly step: ConversationStep | undefined;
  /** The line that was said before it. */
  readonly before: ConversationStep | undefined;
  /** What the Learner says, for the page with their lines. */
  readonly own: readonly ConversationStep[];
  /** Every line of this part, for the strokes at the top. */
  readonly all: readonly ConversationStep[];
  readonly buttons: StepButtons;
  readonly names: ButtonNames;
  /** Whether the line or Next has just appeared and the player takes no tap yet. */
  readonly isGuarded: boolean;
  readonly clipTime: ClipPlayback["clipTime"];
  readonly pressMain: () => void;
  readonly pressNext: () => void;
  readonly toggle: () => void;
  /** Slower for the player. It is on only while the line is said slowly, so every tap on it plays. */
  readonly slower: SlowerStore;
  readonly goOn: () => void;
  readonly send: (event: ConversationEvent) => void;
}

export function useConversation({
  conversation,
  voice,
  audio,
  motion,
  soundStarts,
  firstPlace,
  firstChoices,
  firstRound,
  isGreeted,
  leavesFromLines,
  onChoices,
  onStepBack,
  onLeave,
  onBefore,
}: ConversationOptions): Conversation {
  const [run, dispatch] = useReducer(conversationRun, undefined, () =>
    openConversation(firstPlace, knownChoices(conversation, firstChoices), isGreeted, firstRound),
  );
  const { choices, saying, place, round } = run;
  const key = keyOf(run);
  const keyOfBefore = keyBefore(run);
  const step = useMemo(
    () => key && stepOf(conversation, key, { voice, choices, round }),
    [choices, conversation, key, round, voice],
  );
  const before = useMemo(
    () => keyOfBefore && stepOf(conversation, keyOfBefore, { voice, choices, round }),
    [choices, conversation, keyOfBefore, round, voice],
  );
  const part = "key" in place ? place.part : endPages[place.part].after;
  const ownPart = "countries" in conversation ? "talk" : "stall";
  const own = useMemo(
    () =>
      ownKeys(choices, ownPart).map((one) => stepOf(conversation, one, { voice, choices, round })),
    [choices, conversation, ownPart, round, voice],
  );
  const all = useMemo(
    () => keysOf(part, choices).map((one) => stepOf(conversation, one, { voice, choices, round })),
    [choices, conversation, part, round, voice],
  );
  useClipsAhead(
    audio,
    useMemo(() => all.map(({ line }) => line), [all]),
  );

  const said = stepIn(saying?.what, { step, before, own })?.line;
  const isSlower = isSlowed(run);
  const isSounding = saying?.part === "sounds";
  const { status, clipTime, prepare, stop } = useClipPlayback({
    audio,
    url: said?.clip?.url,
    autoPlay: isSounding,
    turn: run.turn,
    playbackRate: isSlower ? slowerRate : 1,
    onEnd: () => send({ type: "said", failed: false }),
  });

  const last = useRef({ status, turn: run.turn });
  useEffect(() => {
    const lately = last.current;
    last.current = { status, turn: run.turn };
    if (!isSounding || lately.status !== "playing" || lately.turn !== run.turn) return;
    if (status === "failed") send({ type: "said", failed: true });
    if (status === "idle") send({ type: "stopped" });
  }, [isSounding, run.turn, status]);

  const inTheTap = soundStarts === "in-the-tap";
  const waits = saying?.part === "waits";
  useLayoutEffect(() => {
    if (waits && inTheTap) dispatch({ type: "landed" });
  }, [inTheTap, run.turn, waits]);

  const saidStep = stepIn(saying?.what, { step, before, own });
  const stopAt =
    isSounding && saidStep !== undefined && stopsAtGap(saidStep.key, choices)
      ? wordEnd(saidStep, gapAt(saidStep.key, choices))
      : undefined;
  const atStop = useRef<() => void>(() => {});
  atStop.current = () => {
    send({ type: "said", failed: false });
    stop();
  };
  useEffect(
    () =>
      stopAt === undefined
        ? undefined
        : atTime({ motion, clipTime, time: stopAt, onTime: () => atStop.current() }),
    [clipTime, motion, run.turn, stopAt],
  );

  const pauses = isSounding && saying.what === "line" && key === "nice" && !run.hasPaused;
  const pauseAt = pauses && part === "learn" ? wordEnd(step, 1) : undefined;
  useEffect(
    () =>
      pauseAt === undefined
        ? undefined
        : pauseClip({
            audio,
            motion,
            clipTime,
            pauseAt,
            onPaused: () => dispatch({ type: "paused" }),
          }),
    [audio, clipTime, motion, pauseAt, run.turn],
  );

  const told = useRef(choices);
  useEffect(() => {
    if (told.current === choices) return;
    told.current = choices;
    onChoices(choices);
  }, [choices, onChoices]);

  const buttons = conversationButtons(run);
  const isGuarded = useNextGuard(buttons.isReady, motion);
  const mainTap = useLastTap(motion, playTapTime);
  const isNewLine = useLineGuard(place, motion);

  function send(event: ConversationEvent): void {
    const next = conversationRun(run, event);
    const isShown = event.type === "returned" && event.isShown;
    if (next.change !== run.change && !isShown) onBefore();
    const startsSoon = next.saying?.part === "waits" && next.turn !== run.turn;
    if (startsSoon) {
      const url = lineAfter(next, { conversation, voice })?.clip?.url;
      if (url !== undefined && !inTheTap) prepare(url);
    } else if (next.saying === undefined && event.type !== "said") stop();
    dispatch(event);
  }

  function goOn(): void {
    if (isNewLine || isAsking(run) || (isGuarded && buttons.isReady)) return;
    send({ type: "next" });
  }

  return {
    run,
    step,
    before,
    own,
    all,
    buttons,
    names: namesOf(buttons),
    isGuarded: isNewLine || (isGuarded && buttons.isReady),
    clipTime,
    pressMain() {
      if (isNewLine || (buttons.main === "stop" && mainTap.isFresh())) return;
      if (buttons.main === "play") mainTap.keep();
      send({ type: "pressed" });
    },
    pressNext: goOn,
    toggle: () => send({ type: "pressed" }),
    slower: {
      isOn: () => isSlower,
      set: (isSlow) => send({ type: "slowed", isSlow }),
      subscribe: () => () => {},
    },
    goOn,
    send(event) {
      const isFirst = isFirstPlace(place) || (place.part === "lines" && leavesFromLines);
      const leavesLine = event.type === "back" && !hasInnerPage(run);
      if (leavesLine && onStepBack()) return;
      if (leavesLine && isFirst) {
        stop();
        onLeave();
      } else send(event);
    },
  };
}

/**
 * Whether the page has just gone to another line. The second half of a double tap would skip that line, or
 * play it before the Learner has seen it.
 */
function useLineGuard(place: Place, motion: RideMotion): boolean {
  const last = useRef(place);
  const [isNew, setNew] = useState(false);
  useLayoutEffect(() => {
    if (last.current === place) return;
    last.current = place;
    setNew(true);
    return afterTime(motion, lineGuardTime, () => setNew(false));
  }, [motion, place]);
  return isNew;
}

/** In ms. */
const lineGuardTime = 400;

interface Lines {
  readonly step: ConversationStep | undefined;
  readonly before: ConversationStep | undefined;
  readonly own: readonly ConversationStep[];
}

function stepIn(
  what: Saying["what"] | undefined,
  { step, before, own }: Lines,
): ConversationStep | undefined {
  if (what === undefined || what === "line") return step;
  return what === "before" ? before : own[what];
}

/** The line that will be said once the ball has landed. */
function lineAfter(
  run: ConversationRun,
  { conversation, voice }: Pick<ConversationOptions, "conversation" | "voice">,
): SpokenLine | undefined {
  const { saying, choices, round } = run;
  const ownPart = "countries" in conversation ? "talk" : "stall";
  const key =
    typeof saying?.what === "number" ? ownKeys(choices, ownPart)[saying.what] : keyOf(run);
  return key && stepOf(conversation, key, { voice, choices, round }).line;
}

/** When the first words of a line are over, in seconds. */
function wordEnd(
  step: ConversationStep | undefined,
  words: number | undefined,
): number | undefined {
  const syllables = step?.words.slice(0, words).flatMap((word) => word.syllables).length ?? 0;
  return step?.line.clip?.timing?.ends[syllables - 1];
}

interface TimeOptions {
  readonly motion: RideMotion;
  readonly clipTime: ClipPlayback["clipTime"];
  /** In seconds. */
  readonly time: number;
  readonly onTime: () => void;
}

/** Hears that the clip has come to a time, a little before it, because a player is a little late. */
function atTime({ motion, clipTime, time, onTime }: TimeOptions): () => void {
  let cancel: () => void;
  const look = () => {
    if ((clipTime()?.position ?? 0) >= time - pauseLead) onTime();
    else cancel = motion.nextFrame(look);
  };
  cancel = motion.nextFrame(look);
  return () => cancel();
}

interface PauseOptions {
  readonly audio: AudioPlayer;
  readonly motion: RideMotion;
  readonly clipTime: ClipPlayback["clipTime"];
  readonly pauseAt: number;
  /** Hears that the clip has waited, once this line is over. */
  readonly onPaused: () => void;
}

/** Holds the clip once it reaches `pauseAt`, so that the Learner can repeat the first word. */
function pauseClip({ audio, motion, clipTime, pauseAt, onPaused }: PauseOptions): () => void {
  let hasWaited = false;
  let cancel = atTime({
    motion,
    clipTime,
    time: pauseAt,
    onTime: () => {
      audio.hold();
      hasWaited = true;
      cancel = afterTime(motion, pauseTime, () => audio.goOn());
    },
  });
  return () => {
    cancel();
    if (hasWaited) onPaused();
  };
}

const pauseTime = 1400;
/** How long before the end of the word the clip stops, in seconds, because a player is a little late. */
const pauseLead = 0.05;
