import { numberWords, type PriceItem, type VendorLine, type Voice } from "@streetthai/content";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { CloseIcon } from "../../components/close-icon.tsx";
import { PlayButton } from "../../components/play-button.tsx";
import { cn } from "../../lib/utils.ts";
import { browserMotion, type RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide, type BallRide } from "../../ride/use-ball-ride.ts";
import {
  KeyHint,
  StageChoice,
  StagePlayer,
  StageSlower,
  voiceOptions,
} from "../../stage/stage-controls.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { useStageWindow } from "../../stage/stage-window.ts";
import { StageWords } from "../../stage/stage-words.tsx";
import { useSlowerEnd, useSlowReplay } from "../answer-drill/use-slow-replay.ts";
import { StageClipError } from "../phrases/phrase-stage.tsx";
import { meantWords } from "../phrases/word-meanings.ts";
import { nowInSentence } from "./bare-numbers.ts";
import { NumbersFirstLink, type NumbersFirst } from "./numbers-first.tsx";
import { ExitLink } from "./exit-link.tsx";
import type { PricesExit } from "./prices-search.ts";
import { numberSum } from "./number-sum.ts";
import { PriceSum } from "./price-sum.tsx";
import { Baht } from "./baht.tsx";
import { bendLine } from "./bend-line.ts";
import { HopLine, hopLine, useHops } from "./hop-line.tsx";
import type { PriceQuestion } from "./price-questions.ts";
import { byWindow, rem } from "./price-sizes.ts";
import { RunDashes } from "./run-dashes.tsx";

export interface PriceQuestionStageProps {
  /** Every price, which gives the full form of a number that was said short. */
  prices: readonly PriceItem[];
  question: PriceQuestion;
  /** What the vendor says in `voice`. */
  line: VendorLine;
  index: number;
  total: number;
  voice: Voice;
  onVoiceChange: (voice: Voice) => void;
  audio: AudioPlayer;
  pick: number | undefined;
  onPick: (amount: number) => void;
  onNext: () => void;
  exit: PricesExit;
  /** Shows the result so far when the Learner closes. Without it, closing leaves. */
  onStop?: (() => void) | undefined;
  /** Closes as the cross does, for Escape. */
  onClose: () => void;
  /** Offers the Word Set Numbers before the first price. */
  numbersFirst?: NumbersFirst | undefined;
  /** Plays the clip as soon as the question opens. */
  playAtOnce: boolean;
  /** Whether the numbers before it stood alone, so that one line says what is new. */
  isFirstSentence?: boolean;
  motion?: RideMotion | undefined;
}

/**
 * One price on a desktop. Before the pick the vendor's line is a row of equal dashes, and its words,
 * strokes and Thai are not in the page at all. After it the dashes bend into the strokes, Play turns
 * quiet and Next stands beside it, and nothing changes its place. Key it by the question.
 */
export function PriceQuestionStage({
  prices,
  question,
  line,
  index,
  total,
  voice,
  onVoiceChange,
  audio,
  pick,
  onPick,
  onNext,
  exit,
  onStop,
  onClose,
  numbersFirst,
  playAtOnce,
  isFirstSentence = false,
  motion = browserMotion,
}: PriceQuestionStageProps) {
  const window = useStageWindow();
  const [plays, setPlays] = useState(playAtOnce);
  const [isFresh, setIsFresh] = useState(false);
  const slow = useSlowReplay();
  const playback = useClipPlayback({
    audio,
    url: line.clip?.url,
    ...slow.options,
    autoPlay: plays || slow.options.autoPlay,
  });
  useSlowerEnd(slow, playback.status);
  const { amount: answer } = question;
  const sum = useMemo(() => numberSum(line, answer, prices), [answer, line, prices]);
  const words = useMemo(() => meantWords(line), [line]);
  const numbers = useMemo(() => {
    const starts = new Set(numberWords(line).map(({ from }) => from));
    return new Set(words.flatMap(({ from }, place) => (starts.has(from) ? [place] : [])));
  }, [line, words]);
  const hops = useHops({ playback, window, motion });
  const ride = useBallRide({ playback, line, motion });
  const area = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const said = useRef<HTMLDivElement>(null);
  const bend = useRef<(() => void) | undefined>(undefined);
  const titleId = useId();
  const isAnswered = pick !== undefined;
  const isRight = pick === question.amount;

  useEffect(() => {
    (isAnswered ? title : area).current?.focus({ preventScroll: true });
  }, [isAnswered]);

  useEffect(() => () => bend.current?.(), []);

  function choose(amount: number | undefined) {
    if (isAnswered || amount === undefined) return;
    setIsFresh(true);
    onPick(amount);
    if (said.current === null) return;
    bend.current = bendLine({
      stage: said.current,
      from: hopLine(window),
      scale: window.scale,
      motion,
    });
  }

  function changeVoice(next: Voice) {
    bend.current?.();
    setPlays(!isAnswered);
    slow.rest();
    onVoiceChange(next);
  }

  const pickKeys = isAnswered
    ? {}
    : Object.fromEntries(
        question.options.map((_, place) => [`${place + 1}`, () => choose(question.options[place])]),
      );
  useStageKeys(
    {
      ...pickKeys,
      " ": playback.toggle,
      Enter: isAnswered ? onNext : undefined,
      Escape: onClose,
    },
    (key) => !(key in pickKeys) || area.current?.contains(document.activeElement) === true,
  );

  return (
    <main className="flex h-dvh scroll-pb-36 flex-col overflow-y-auto bg-background px-10 pt-5 text-foreground snug:px-14 grand:px-22">
      <div className="flex h-11 w-full max-w-415 shrink-0 items-center">
        <ExitLink
          exit={exit}
          onStop={onStop}
          aria-label="Close"
          aria-keyshortcuts="Escape"
          className="-ml-3.5 flex size-11 shrink-0 items-center justify-center rounded-full transition-colors duration-120 hover:bg-muted"
        >
          <CloseIcon className="size-5.5" />
        </ExitLink>
        <span className="ml-0.5">
          <KeyHint>Esc</KeyHint>
        </span>
        <p className="ml-3.5 w-19.5 shrink-0 pl-1.5 text-ui-md font-medium">
          {index + 1} of {total}
        </p>
        <RunDashes
          width={byWindow(window, [330, 420, 480, 560])}
          stroke={5}
          gap={7}
          ball={8}
          total={total}
          done={index}
        />
        <div className="-mr-3.5 ml-auto flex shrink-0 items-center gap-2.5">
          <span aria-hidden="true" className="text-ui-sm text-muted-foreground grand:text-ui-md">
            Their voice
          </span>
          <StageChoice
            label="Their voice"
            options={voiceOptions}
            chosen={voice}
            onChoose={changeVoice}
          />
        </div>
      </div>
      <section
        ref={area}
        tabIndex={-1}
        aria-labelledby={titleId}
        className="flex w-full max-w-415 flex-1 shrink-0 flex-col pt-4.5 outline-none snug:pt-5.5 roomy:pt-8.5 grand:pt-13"
      >
        <p className="flex min-h-5 shrink-0 gap-x-4 text-ui-sm text-muted-foreground grand:text-ui-md">
          {line.clip?.source === "preview" && <span>AI voice</span>}
          {numbersFirst && index === 0 && !isAnswered && <NumbersFirstLink offer={numbersFirst} />}
        </p>
        <h1
          ref={title}
          id={titleId}
          tabIndex={-1}
          className="mt-1 shrink-0 text-[2.25rem] leading-[1.2] font-medium tracking-[-0.02em] outline-none snug:text-[2.5rem] snug:tracking-[-0.03em] roomy:text-[2.75rem] grand:text-[3.25rem]"
        >
          {isAnswered ? (
            <>
              <span aria-hidden="true">{isRight ? "Right" : "Not quite"}</span>
              <span className="sr-only">
                {isRight ? "Right." : `Not quite. You picked ${pick} baht.`}
                {` It was ${question.amount} baht.`}
              </span>
            </>
          ) : (
            asks
          )}
        </h1>
        <div
          ref={said}
          className="flex flex-1 shrink-0 flex-col justify-center"
          style={{ minHeight: rem(hopLine(window).height) }}
        >
          {isAnswered ? (
            <>
              <StageWords
                syllables={line.syllables}
                thai={line.thai}
                largest={byWindow(
                  window,
                  sum === undefined ? [80, 92, 104, 104] : [56, 68, 84, 92],
                )}
                largestInTwoRows={46}
                smallest={28}
                meanings={sum && words.map(({ meaning }) => meaning)}
                marked={numbers}
                ride={isRight ? withoutFlight(ride) : ride}
                centred
                restsAtEnd={isRight}
              />
              {sum !== undefined && <PriceSum sum={sum} onStage className="shrink-0 pb-4" />}
            </>
          ) : (
            <HopLine window={window} hops={hops} />
          )}
        </div>
        <div role="group" aria-label={asks} className="flex shrink-0 gap-4">
          {question.options.map((amount, place) => (
            <AmountTile
              key={amount}
              amount={amount}
              place={place + 1}
              state={tileState(amount, question.amount, pick)}
              pops={isFresh}
              onPick={() => choose(amount)}
            />
          ))}
        </div>
        <div
          data-slot="screen-footer"
          className="sticky bottom-0 shrink-0 bg-background pt-5.5 pb-9 snug:pt-6.5 roomy:pt-7.5 grand:pt-10"
        >
          <StagePlayer
            play={
              <PlayButton
                playback={playback}
                label="Play the price"
                size="stage"
                quiet={isAnswered}
                ride={{
                  home: ride.home,
                  ballIsOut: hops.dash !== undefined || (isAnswered && !isRight && ride.ballIsOut),
                }}
              />
            }
          >
            {isAnswered && (
              <StageSlower slower={slow.isSlower} onSlowerChange={slow.onSlowerChange} />
            )}
            {isAnswered && (
              <button
                type="button"
                data-practice=""
                onClick={onNext}
                aria-keyshortcuts="Enter"
                className="flex h-17 w-50 shrink-0 items-center justify-center gap-2.5 rounded-full bg-primary text-ui-lead font-medium text-primary-foreground transition-[scale] duration-120 ease-settle active:scale-96 snug:w-60 roomy:w-64 grand:w-70 motion-reduce:active:scale-100"
              >
                Next
                <KeyHint>Enter</KeyHint>
              </button>
            )}
            {playback.status === "failed" ? (
              <div className="max-w-110 snug:max-w-120 grand:max-w-130">
                <StageClipError playback={playback} />
              </div>
            ) : isFirstSentence && !isAnswered ? (
              <p className="text-ui-md">{nowInSentence}</p>
            ) : (
              index === 0 &&
              !isAnswered &&
              playback.status === "idle" && (
                <p className="text-ui-sm text-muted-foreground">
                  Hear a vendor say a price. Pick what you heard.
                </p>
              )
            )}
          </StagePlayer>
        </div>
      </section>
    </main>
  );
}

const asks = "Which price did you hear?";

/** After a right answer the ball stays at the end of the line instead of flying to Play. */
function withoutFlight(ride: BallRide): BallRide {
  return ride.phase === "returning" ? { ...ride, phase: "home", ballIsOut: false } : ride;
}

type TileState = keyof typeof tileStates;

interface AmountTileProps {
  amount: number;
  /** The number key that picks it. */
  place: number;
  state: TileState;
  /** Whether the check pops in, as right after the pick. */
  pops: boolean;
  onPick: () => void;
}

function AmountTile({ amount, place, state, pops, onPick }: AmountTileProps) {
  const { spoken, said, look } = tileStates[state];
  const isLive = state === "live";
  return (
    <button
      type="button"
      data-option={isLive ? "over-clip" : undefined}
      data-result={state}
      aria-label={`${amount} baht${spoken}`}
      aria-disabled={!isLive}
      aria-keyshortcuts={isLive ? `${place}` : undefined}
      onClick={onPick}
      className={cn(
        "flex h-31 min-w-0 flex-1 basis-0 flex-col justify-between rounded-[1.75rem] px-4.5 pt-4 pb-3 text-left transition-[background-color,color,scale] duration-150 ease-settle snug:h-33 snug:px-5.5 snug:pt-4.5 snug:pb-3.5 roomy:h-38 roomy:px-6.5 roomy:pt-5 roomy:pb-4.5 grand:h-46 grand:px-7.5 grand:pt-6 grand:pb-5.5 forced-colors:outline-1",
        look,
      )}
    >
      <span className="flex h-6.5 w-full shrink-0 items-center justify-between text-ui-md font-medium">
        <span className={cn(state === "right" && "text-secondary-foreground/80")}>{said}</span>
        {isLive && <KeyHint>{`${place}`}</KeyHint>}
        {state === "right" && (
          <span
            className={cn(
              "flex size-6.5 items-center justify-center rounded-full bg-primary text-primary-foreground",
              pops &&
                "motion-safe:animate-in motion-safe:duration-300 motion-safe:ease-settle motion-safe:fade-in-0 motion-safe:zoom-in-50",
            )}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </span>
        )}
        {state === "picked" && <CloseIcon className="size-6" />}
      </span>
      <span className="text-[3rem] leading-[1.1] font-medium tracking-[-0.03em] whitespace-nowrap snug:text-[3.5rem] roomy:text-[4rem] grand:text-[5.25rem]">
        <Baht amount={amount} />
      </span>
    </button>
  );
}

function tileState(amount: number, answer: number, pick: number | undefined): TileState {
  if (pick === undefined) return "live";
  if (amount === answer) return "right";
  return amount === pick ? "picked" : "out";
}

const tileStates = {
  live: {
    spoken: "",
    said: "",
    look: "bg-card text-card-foreground hover:bg-muted active:scale-98 motion-reduce:active:scale-100",
  },
  right: {
    spoken: ", correct answer",
    said: "It was",
    look: "bg-secondary text-secondary-foreground",
  },
  picked: {
    spoken: ", your answer",
    said: "You picked",
    look: "bg-card text-card-foreground",
  },
  out: { spoken: "", said: "", look: "bg-card text-muted-foreground" },
} as const;
