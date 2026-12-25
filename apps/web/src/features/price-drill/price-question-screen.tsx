import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { iconButtonClassName } from "../../components/action-class.ts";
import { CloseIcon } from "../../components/close-icon.tsx";
import { PlayButton } from "../../components/play-button.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import { cn } from "../../lib/utils.ts";
import { browserMotion, type RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { afterTime } from "./after-time.ts";
import { AmountTiles } from "./amount-tiles.tsx";
import { bendLine } from "./bend-line.ts";
import { ExitLink } from "./exit-link.tsx";
import type { PricesExit } from "./prices-search.ts";
import type { PriceQuestion } from "./price-questions.ts";
import { SoundLine, soundLineSize, useLineSound } from "./sound-line.tsx";

export interface PriceQuestionScreenProps {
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
  /** Plays the clip a moment after the question opens. */
  playsByItself: boolean;
  motion?: RideMotion | undefined;
}

/**
 * One price on a phone. Before the pick the vendor's line is a thin straight line, and its words and
 * strokes are not in the page at all. The amounts wait until the clip was heard once. After the pick
 * the line bends into the strokes, Play opens into Next with a small Play beside it, and the amounts
 * keep their places. Key it by the question.
 */
export function PriceQuestionScreen({
  question: { amount, line, clipUrl, options, voice },
  position,
  total,
  audio,
  exit,
  pick,
  onPick,
  onNext,
  onSkip,
  playsByItself,
  motion = browserMotion,
}: PriceQuestionScreenProps) {
  const [isHeard, setIsHeard] = useState(false);
  const [waitsToPlay, setWaitsToPlay] = useState(playsByItself);
  const [isTight, setIsTight] = useState(false);
  const playback = useClipPlayback({ audio, url: clipUrl, onEnd: () => setIsHeard(true) });
  const sound = useLineSound(playback, motion);
  const ride = useBallRide({ playback, line, motion });
  const area = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const said = useRef<HTMLDivElement>(null);
  const bend = useRef<(() => void) | undefined>(undefined);
  const titleId = useId();
  const { status, toggle, clipTime } = playback;
  const isAnswered = pick !== undefined;
  const isRight = pick === amount;
  const isSilent = status === "failed" && !isAnswered;
  const playLabel = `Play the price, ${voice} voice`;

  useEffect(() => {
    (isAnswered ? title : area).current?.focus({ preventScroll: true });
  }, [isAnswered]);

  useEffect(() => {
    if (!waitsToPlay) return;
    return afterTime(motion, pauseBeforeClip, () => {
      setWaitsToPlay(false);
      toggle();
    });
  }, [motion, toggle, waitsToPlay]);

  useEffect(() => {
    const clip = sound.isSounding && !isHeard ? clipTime() : undefined;
    if (clip === undefined) return;
    const left = (clip.length - clip.position) * 1000;
    return afterTime(motion, left + lostEndAfter, () => setIsHeard(true));
  }, [clipTime, isHeard, motion, sound.isSounding]);

  useLayoutEffect(() => {
    const page = document.documentElement;
    if (isAnswered && page.scrollHeight > page.clientHeight) setIsTight(true);
  }, [isAnswered]);

  useEffect(() => () => bend.current?.(), []);

  function play() {
    setWaitsToPlay(false);
    toggle();
  }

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
      count={`${position} of ${total}`}
      footer={
        isSilent ? (
          <div key="silent" className="flex flex-col gap-2 pb-1.5">
            <PillButton onClick={play}>Try again</PillButton>
            <QuietButton onClick={onSkip}>Skip</QuietButton>
          </div>
        ) : isAnswered ? (
          <div key="answered" className="flex items-center gap-3 pt-6.5 pb-1.5">
            <PillButton onClick={onNext} className="min-w-0 flex-1 animate-ball-to-pill">
              Next
            </PillButton>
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
          <div key="asked" className="flex min-h-23 items-center justify-center">
            <PlayButton
              playback={{ ...playback, toggle: play }}
              label={playLabel}
              size="full"
              ride={{ home: ride.home, ballIsOut: sound.ballIsOut }}
            />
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
        <p className="min-h-5 pt-1.5 text-ui-sm text-muted-foreground">
          {line.clip?.source === "preview" && !isSilent && "Preview Audio"}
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
          ) : isAnswered ? (
            <ToneSyllables
              syllables={line.syllables}
              size={isTight ? "list" : "long"}
              ride={ride}
            />
          ) : (
            <div className="relative">
              <SoundLine isWaiting={status === "playing" && !sound.isSounding} sound={sound} />
              {position === 1 && !playsByItself && !isHeard && sound.isSounding && (
                <p className="absolute inset-x-0 top-15.5 text-ui-sm text-muted-foreground">
                  Can't hear it? Check volume or silent mode
                </p>
              )}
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
  /** Which price of how many is open. */
  count?: string;
  footer?: ReactNode;
  children: ReactNode;
}

/** The frame of a price question: close, the count in the centre, and the buttons at the bottom. */
export function PriceScreenFrame({ exit, count, footer, children }: PriceScreenFrameProps) {
  return (
    <ScreenFrame
      slot="price-drill"
      headerClassName="grid grid-cols-[1fr_auto_1fr] px-3"
      header={
        <>
          <ExitLink exit={exit} aria-label="Close" className={iconButtonClassName}>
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

const asks = "Which price did you hear?";
const couldNotPlay = "Couldn't play this price.";
const pauseBeforeClip = 700;
/** How long after its length a clip counts as heard when its end is never reported, in ms. */
const lostEndAfter = 2000;

interface TryAgainButtonProps {
  onClick: () => void;
}

function TryAgainButton({ onClick }: TryAgainButtonProps) {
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

function SoundOffIcon() {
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

const strokeIcon = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
