import { numberWords, type PriceItem } from "@streetthai/content";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { iconButtonClassName } from "../../components/action-class.ts";
import { CloseIcon } from "../../components/close-icon.tsx";
import { PlayButton } from "../../components/play-button.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { SlowerToggle } from "../../components/slower-toggle.tsx";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import { cn } from "../../lib/utils.ts";
import { browserMotion, type RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { AnswerWords } from "../answer-drill/answer-words.tsx";
import { useSlowerEnd, useSlowReplay } from "../answer-drill/use-slow-replay.ts";
import { AmountTiles } from "./amount-tiles.tsx";
import { bendLine } from "./bend-line.ts";
import { ExitLink } from "./exit-link.tsx";
import { nowInSentence } from "./bare-numbers.ts";
import { NumbersFirstLink, type NumbersFirst } from "./numbers-first.tsx";
import { numberSum } from "./number-sum.ts";
import { PriceSum } from "./price-sum.tsx";
import type { PricesExit } from "./prices-search.ts";
import type { PriceQuestion } from "./price-questions.ts";
import { SilentHint } from "./silent-hint.tsx";
import { SoundLine, soundLineSize } from "./sound-line.tsx";
import { useFirstHearing } from "./use-first-hearing.ts";

export interface PriceQuestionScreenProps {
  /** Every price, which gives the full form of a number that was said short. */
  prices: readonly PriceItem[];
  question: PriceQuestion;
  position: number;
  total: number;
  audio: AudioPlayer;
  exit: PricesExit;
  pick: number | undefined;
  onPick: (amount: number) => void;
  onNext: () => void;
  /** Leaves out a price whose clip cannot play. */
  onSkip: () => void;
  /** Shows the result so far when the Learner closes. Without it, closing leaves. */
  onStop?: (() => void) | undefined;
  /** Offers the Word Set Numbers before the first price. */
  numbersFirst?: NumbersFirst | undefined;
  /** Plays the clip a moment after the question opens. */
  playsByItself: boolean;
  /** Whether the numbers before it stood alone, so that one line says what is new. */
  isFirstSentence?: boolean;
  motion?: RideMotion | undefined;
}

/**
 * One price on a phone. Before the pick the vendor's line is a thin straight line, and its words and
 * strokes are not in the page at all. The amounts wait until the clip was heard once. After the pick
 * the line bends into the strokes, each word shows its meaning, one line says how the number words make the
 * amount, Play opens into Next with a small Play beside it, and the amounts keep their places: a crowded
 * page makes the words smaller, and then sets that line above them. Key it by the question.
 */
export function PriceQuestionScreen({
  prices,
  question: { amount, line, clipUrl, options, voice },
  position,
  total,
  audio,
  exit,
  pick,
  onPick,
  onNext,
  onSkip,
  onStop,
  numbersFirst,
  playsByItself,
  isFirstSentence = false,
  motion = browserMotion,
}: PriceQuestionScreenProps) {
  const [crowding, setCrowding] = useState(0);
  const slow = useSlowReplay();
  const { playback, sound, isHeard, play } = useFirstHearing({
    audio,
    url: clipUrl,
    playsByItself,
    replay: slow.options,
    motion,
  });
  useSlowerEnd(slow, playback.status);
  const sum = useMemo(() => numberSum(line, amount, prices), [amount, line, prices]);
  const numbers = useMemo(() => new Set(numberWords(line).map(({ from }) => from)), [line]);
  const ride = useBallRide({ playback, line, motion });
  const area = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const said = useRef<HTMLDivElement>(null);
  const bend = useRef<(() => void) | undefined>(undefined);
  const titleId = useId();
  const { status } = playback;
  const isAnswered = pick !== undefined;
  const isRight = pick === amount;
  const isSilent = status === "failed" && !isAnswered;
  const mayBeSilent = position === 1 && !playsByItself && !isHeard && sound.isSounding;
  const playLabel = `Play the price, ${voice} voice`;

  useEffect(() => {
    (isAnswered ? title : area).current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [isAnswered]);

  useLayoutEffect(() => {
    const block = said.current?.firstElementChild;
    if (!isAnswered || !block || crowding === sumAbove) return;
    const page = document.documentElement;
    const check = () => {
      if (page.scrollHeight > page.clientHeight) setCrowding(crowding + 1);
    };
    check();
    const observer = new ResizeObserver(check);
    observer.observe(block);
    return () => observer.disconnect();
  }, [isAnswered, crowding]);

  useEffect(() => () => bend.current?.(), []);

  function choose(picked: number) {
    onPick(picked);
    if (said.current === null) return;
    bend.current = bendLine({
      stage: said.current,
      from: soundLineSize(said.current.clientWidth),
      scale: 1,
      motion,
    });
  }

  return (
    <PriceScreenFrame
      exit={exit}
      onStop={onStop}
      count={`${position} of ${total}`}
      footer={
        isSilent ? (
          <div key="silent" className="flex flex-col gap-2 pb-1.5">
            <PillButton onClick={play}>Try again</PillButton>
            <QuietButton onClick={onSkip}>Skip</QuietButton>
          </div>
        ) : isAnswered ? (
          <div
            key="answered"
            className="scroll-fade-bottom flex items-center gap-3 pt-6.5 pb-1.5 @max-[10rem]:-mx-3 @max-[10rem]:gap-2"
          >
            <PillButton
              onClick={onNext}
              className="min-w-0 flex-1 animate-ball-to-pill @max-[15rem]:px-1"
            >
              Next
            </PillButton>
            <div className="@max-[13rem]:hidden">
              <SlowerToggle slower={slow.isSlower} onSlowerChange={slow.onSlowerChange} />
            </div>
            <div className="motion-safe:animate-in motion-safe:duration-260 motion-safe:ease-settle motion-safe:fade-in-0 motion-safe:zoom-in-75">
              {status === "failed" ? (
                <TryAgainButton onClick={play} />
              ) : (
                <PlayButton
                  playback={playback}
                  label={playLabel}
                  size="compact"
                  quiet
                  ride={ride}
                />
              )}
            </div>
          </div>
        ) : (
          <div
            key="asked"
            className="relative flex min-h-23 items-center justify-center @max-[10rem]:min-h-19 @max-[10rem]:[&_button]:size-15 @max-[10rem]:[&_svg]:size-7"
          >
            <PlayButton
              playback={{ ...playback, toggle: play }}
              label={playLabel}
              size="full"
              ride={{ home: ride.home, ballIsOut: sound.ballIsOut }}
            />
            {mayBeSilent && <SilentHint place="under Play" />}
          </div>
        )
      }
    >
      <section
        ref={area}
        tabIndex={-1}
        aria-labelledby={titleId}
        className="@container flex flex-1 flex-col px-6 outline-none"
      >
        <h1
          ref={title}
          id={titleId}
          tabIndex={-1}
          className="pt-4 text-[1.625rem] leading-8.5 font-medium tracking-[-0.02em] outline-none @min-[330px]:text-ui-xl"
        >
          {isAnswered ? (
            <>
              <span aria-hidden="true">{isRight ? "Right" : "Not quite"}</span>
              <span className="sr-only">
                {isRight ? "Right." : `Not quite. You picked ${pick} baht.`}
                {` It was ${amount} baht.`}
              </span>
            </>
          ) : (
            asks
          )}
        </h1>
        <p className="flex min-h-5 flex-wrap gap-x-2 pt-1.5 text-ui-sm text-muted-foreground">
          {line.clip?.source === "preview" && !isSilent && <span>AI voice</span>}{" "}
          {isFirstSentence && !isAnswered && !isSilent && (
            <span className="text-foreground @max-[330px]:tracking-tight">{nowInSentence}</span>
          )}
          {numbersFirst && position === 1 && !isAnswered && !isSilent && (
            <span className="ml-auto">
              <NumbersFirstLink offer={numbersFirst} />
            </span>
          )}
        </p>
        <div
          ref={said}
          className="flex flex-1 flex-col justify-center motion-safe:**:data-[slot=tone-syllable-text]:animate-words-rise"
        >
          {isSilent ? (
            <div role="alert" className="flex flex-col gap-3.5">
              <SoundOffIcon />
              <p className="text-ui-lead-lg">{couldNotPlay}</p>
            </div>
          ) : isAnswered && sum !== undefined ? (
            <div className="flex flex-col pt-3 pb-4">
              <AnswerWords
                line={line}
                largest={crowding < smallWords ? 30 : 19}
                ride={ride}
                marked={numbers}
              />
              <PriceSum sum={sum} className={crowding < sumAbove ? "pt-3" : "order-first pb-5"} />
            </div>
          ) : isAnswered ? (
            <ToneSyllables
              syllables={line.syllables}
              size={crowding < smallWords ? "long" : "list"}
              ride={ride}
            />
          ) : (
            <div className="relative">
              <SoundLine isWaiting={status === "playing" && !sound.isSounding} sound={sound} />
              {mayBeSilent && <SilentHint place="under the line" />}
            </div>
          )}
        </div>
        {isAnswered && status === "failed" && (
          <p role="alert" className="sr-only">
            {couldNotPlay}
          </p>
        )}
        <AmountTiles
          label={asks}
          options={options}
          answer={amount}
          pick={pick}
          isWaiting={!isHeard}
          onPick={choose}
        />
      </section>
    </PriceScreenFrame>
  );
}

export interface PriceScreenFrameProps {
  exit: PricesExit;
  onStop?: (() => void) | undefined;
  /** Which price of how many is open. */
  count?: string;
  footer?: ReactNode;
  children: ReactNode;
}

/** The frame of a price question: close, the count in the centre, and the buttons at the bottom. */
export function PriceScreenFrame({ exit, onStop, count, footer, children }: PriceScreenFrameProps) {
  return (
    <ScreenFrame
      slot="price-drill"
      headerClassName="grid grid-cols-[1fr_auto_1fr] px-3"
      header={
        <>
          <ExitLink exit={exit} onStop={onStop} aria-label="Close" className={iconButtonClassName}>
            <CloseIcon className="size-5.5" />
          </ExitLink>
          <p className="text-ui-md text-muted-foreground">{count}</p>
        </>
      }
      footer={footer}
      footerClassName="@container bg-background px-6 pb-[max(34px,env(safe-area-inset-bottom,0px))]"
    >
      {children}
    </ScreenFrame>
  );
}

export interface PriceButtonProps {
  onClick: (event: MouseEvent) => void;
  className?: string;
  children: ReactNode;
}

/** The one ink pill of a price screen. */
export function PillButton({ onClick, className, children }: PriceButtonProps) {
  return (
    <button type="button" onClick={onClick} className={cn(pillLook, className)}>
      {children}
    </button>
  );
}

/** The text button under a `PillButton`. */
export function QuietButton({ onClick, className, children }: PriceButtonProps) {
  return (
    <button type="button" onClick={onClick} className={cn(quietLook, className)}>
      {children}
    </button>
  );
}

export const pillLook =
  "flex min-h-15 items-center justify-center rounded-full bg-primary px-5 py-2 text-ui-lead font-medium text-primary-foreground transition-[scale] duration-120 ease-settle touch-control active:scale-96 motion-reduce:active:scale-100";

export const quietLook =
  "flex min-h-13 items-center justify-center rounded-full px-5 py-2 text-ui-lead font-medium transition-colors duration-120 ease-settle touch-control active:bg-muted";

export interface TryAgainButtonProps {
  onClick: () => void;
}

/** Takes the place of the small Play when the clip cannot load. */
export function TryAgainButton({ onClick }: TryAgainButtonProps) {
  return (
    <button
      type="button"
      aria-label="Try again"
      onClick={onClick}
      className="flex size-15 shrink-0 items-center justify-center rounded-full bg-card text-card-foreground transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" {...strokeIcon}>
        <path d="M20 11a8 8 0 1 0-2.3 5.6M20 4v7h-7" />
      </svg>
    </button>
  );
}

/** Stands over the words that say that a clip could not play. */
export function SoundOffIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-8 text-muted-foreground"
      {...strokeIcon}
    >
      <path d="M11 5L6 9H3v6h3l5 4zM16 9.5l5 5M21 9.5l-5 5" />
    </svg>
  );
}

const asks = "Which price did you hear?";
const couldNotPlay = "Couldn't play this price.";

const strokeIcon = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/** What a page without room for the answer gives up, one after the other. */
const smallWords = 1;
const sumAbove = 2;
