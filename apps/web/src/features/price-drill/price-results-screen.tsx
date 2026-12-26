import { numberWords, type PriceItem } from "@streetthai/content";
import { useEffect, useId, useMemo, useRef, type MouseEvent } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { ClipPlayback } from "../../audio/use-clip-playback.ts";
import { ClipError } from "../../components/play-button.tsx";
import { PlaySurface } from "../../components/play-surface.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { AnswerWords } from "../answer-drill/answer-words.tsx";
import { PlayGlyph } from "../steps/step-player.tsx";
import { ExitLink } from "./exit-link.tsx";
import type { PricesExit } from "./prices-search.ts";
import { numberSum, type NumberSum } from "./number-sum.ts";
import { PriceSum } from "./price-sum.tsx";
import { formatBaht } from "./price-format.ts";
import { PillButton, pillLook, QuietButton, quietLook } from "./price-question-screen.tsx";
import type { MissedPrice } from "./price-run.ts";
import { scoreOf, stillMissed, type PriceTurns } from "./price-turns.ts";
import { RunRows } from "./run-rows.tsx";
import { useOneOfMany } from "./use-one-of-many.ts";

export interface PriceResultsScreenProps {
  turns: PriceTurns;
  prices: readonly PriceItem[];
  audio: AudioPlayer;
  exit: PricesExit;
  /** Asks the missed prices again. */
  onRetry?: () => void;
  /** Starts a new run. */
  onAgain?: () => void;
  /** Stands for a run that was closed before its end, and leads back into it. */
  rest?: RestOfRun | undefined;
  motion?: RideMotion | undefined;
}

/** The prices that a Learner has not answered yet. */
export interface RestOfRun {
  /** The number of the next price. */
  readonly next: number;
  readonly onGoOn: () => void;
}

/**
 * The end of a round on a phone: the score, the whole run as dashes, and every price that is still
 * missed as a row that plays it. With many of them the page scrolls above the buttons.
 */
export function PriceResultsScreen({
  turns,
  prices,
  audio,
  exit,
  onRetry,
  onAgain,
  rest,
  motion,
}: PriceResultsScreenProps) {
  const missedId = useId();
  const title = useRef<HTMLHeadingElement>(null);
  const { last, playbackOf, toggle } = useOneOfMany(audio);
  const missed = stillMissed(turns);
  const { heard, of } = scoreOf(turns);
  const isPerfect = missed.length === 0;
  const isWholeRun = isPerfect && of === turns.questions.length;
  const activeId = last ?? missed[0]?.question.id;

  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, []);

  return (
    <ScreenFrame
      slot="price-results"
      headerClassName="hidden"
      footerClassName="scroll-fade-bottom flex flex-col gap-2 bg-background px-6 pt-4 pb-[max(40px,env(safe-area-inset-bottom,0px))]"
      footer={
        rest ? (
          <>
            <ExitLink exit={exit} onClick={keepOnDoubleTap} className={pillLook}>
              Done
            </ExitLink>
            <QuietButton onClick={unlessDoubleTap(rest.onGoOn)}>
              Go on with price {rest.next}
            </QuietButton>
          </>
        ) : isPerfect ? (
          <>
            <ExitLink exit={exit} onClick={keepOnDoubleTap} className={pillLook}>
              Done
            </ExitLink>
            <QuietButton onClick={unlessDoubleTap(onAgain)}>Go again</QuietButton>
          </>
        ) : (
          <>
            <PillButton onClick={unlessDoubleTap(onRetry)}>Try {missed.length} again</PillButton>
            <ExitLink exit={exit} onClick={keepOnDoubleTap} className={quietLook}>
              Done
            </ExitLink>
          </>
        )
      }
    >
      <div className="flex flex-1 flex-col px-6 pt-5">
        <h1
          ref={title}
          tabIndex={-1}
          data-slot="price-score"
          className="flex flex-wrap items-baseline gap-x-3 outline-none"
        >
          <span className="text-ui-number">{isWholeRun ? `All ${of}` : heard}</span>{" "}
          <span className="text-ui-md text-muted-foreground">
            {isWholeRun ? "heard right" : `of ${of} heard right`}
          </span>
        </h1>
        <div className={isPerfect ? "flex-1" : "h-9 shrink-0"} />
        <RunRows
          total={turns.questions.length}
          missed={new Set(missed.map(({ index }) => index))}
          isLarge={isPerfect}
        />
        <div className={isPerfect ? "flex-1" : "min-h-8 flex-1"} />
        {!isPerfect && (
          <section aria-labelledby={missedId} className="-mx-3 shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 pb-1">
              <h2 id={missedId} className="text-ui-md font-medium">
                {countWords[missed.length - 1] ?? missed.length} to hear again
              </h2>
              {missed.some(({ question }) => question.line.clip?.source === "preview") && (
                <p className="text-ui-sm text-muted-foreground">AI voice</p>
              )}
            </div>
            <ul className="flex flex-col">
              {missed.map((price) => (
                <MissedRow
                  key={price.question.id}
                  price={price}
                  sum={numberSum(price.question.line, price.question.amount, prices)}
                  playback={playbackOf(price.question.id)}
                  isActive={price.question.id === activeId}
                  onToggle={() => toggle(price.question.id, price.question.clipUrl)}
                  motion={motion}
                />
              ))}
            </ul>
          </section>
        )}
        {!isPerfect && <div className="flex-1" />}
      </div>
    </ScreenFrame>
  );
}

interface MissedRowProps {
  price: MissedPrice;
  sum: NumberSum | undefined;
  playback: ClipPlayback;
  /** Whether the ring waits on this row. */
  isActive: boolean;
  onToggle: () => void;
  motion?: RideMotion | undefined;
}

function MissedRow({
  price: { question, picked },
  sum,
  playback,
  isActive,
  onToggle,
  motion,
}: MissedRowProps) {
  const soundId = useId();
  const numbers = useMemo(
    () => new Set(numberWords(question.line).map(({ from }) => from)),
    [question.line],
  );
  const ride = useBallRide({ playback, line: question.line, motion });
  return (
    <li data-slot="missed-price" className="relative px-3 py-2.5">
      <PlaySurface
        playback={playback}
        meaning={`It was ${question.amount} baht. You picked ${picked} baht.`}
        describedBy={soundId}
        onPlay={onToggle}
      />
      <div className="pointer-events-none relative">
        <p aria-hidden="true" className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="text-ui-lead">{formatBaht(question.amount)}</span>
          <span className="flex items-center gap-2.5 text-ui-sm text-muted-foreground">
            You picked {formatBaht(picked)}
            <PlayGlyph sounds={playback.status === "playing"} className="size-5 text-foreground" />
          </span>
        </p>
        <div id={soundId} aria-hidden="true">
          {sum === undefined ? (
            <ToneSyllables
              syllables={question.line.syllables}
              size="list"
              ride={isActive ? ride : undefined}
            />
          ) : (
            <>
              <AnswerWords
                line={question.line}
                largest={23}
                ride={ride}
                ring={isActive}
                marked={numbers}
              />
              {!sum.isPlain && <PriceSum sum={sum} className="pt-2" />}
            </>
          )}
        </div>
        <ClipError playback={playback} className="text-left" />
      </div>
    </li>
  );
}

/** The second tap of a double tap on the last Next lands on these buttons, and must do nothing. */
function unlessDoubleTap(act: (() => void) | undefined): (event: MouseEvent) => void {
  return ({ detail }) => {
    if (detail < 2) act?.();
  };
}

function keepOnDoubleTap(event: MouseEvent): void {
  if (event.detail > 1) event.preventDefault();
}

const countWords = [
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
] as const;
