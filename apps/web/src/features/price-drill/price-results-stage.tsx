import { lineWords, numberWords, type PriceItem, type SpokenLine } from "@streetthai/content";
import { largestFitting, lineSize, placeMeanings } from "@streetthai/ui";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { ClipPlayback } from "../../audio/use-clip-playback.ts";
import { TextRuler } from "../../components/text-ruler.tsx";
import { RidingBall } from "../../components/tone-syllables.tsx";
import { cn } from "../../lib/utils.ts";
import { browserMotion, type RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { useStageWindow } from "../../stage/stage-window.ts";
import { markedType, meaningGap, WordRow } from "../../stage/stage-words.tsx";
import { StageClipError } from "../phrases/phrase-stage.tsx";
import { stagePill, stageQuiet } from "../answer-drill/answer-end-stage.tsx";
import { keepOnDoubleTap, unlessDoubleTap } from "../answer-drill/missed-answers.tsx";
import { ExitLink } from "./exit-link.tsx";
import type { PricesExit } from "./prices-search.ts";
import { numberSum, type NumberSum } from "./number-sum.ts";
import { PriceSum } from "./price-sum.tsx";
import type { RestOfRun } from "./price-results-screen.tsx";
import { Baht } from "./baht.tsx";
import { formatBaht } from "./price-format.ts";
import { useLateEnter } from "./use-late-enter.ts";
import { useOneOfMany } from "./use-one-of-many.ts";
import { missedPrices, vendorLine, type MissedPrice, type PriceRun } from "./price-run.ts";
import { byWindow, drillWidth, rem } from "./price-sizes.ts";
import { RunDashes } from "./run-dashes.tsx";

export interface PriceResultsStageProps {
  run: PriceRun;
  prices: readonly PriceItem[];
  audio: AudioPlayer;
  /** Asks the missed prices again. */
  onRetry?: () => void;
  /** Starts a new run. */
  onAgain?: () => void;
  /** Stands for a run that was closed before its end, and leads back into it. */
  rest?: RestOfRun | undefined;
  exit: PricesExit;
  /** Leaves as `exit` does, for Escape. */
  onClose: () => void;
  motion?: RideMotion | undefined;
}

/**
 * The end of a run on a desktop: the score, the run as a line, and every missed price as a card that
 * plays it. Up to two missed prices fit without scrolling. With more, the cards scroll between the score
 * and Done, and in a low window everything over Done scrolls.
 */
export function PriceResultsStage({
  run,
  prices,
  audio,
  onRetry,
  onAgain,
  rest,
  exit,
  onClose,
  motion = browserMotion,
}: PriceResultsStageProps) {
  const window = useStageWindow();
  const missedId = useId();
  const title = useRef<HTMLHeadingElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const { playback, playbackOf, toggle } = useOneOfMany(audio);
  const missed = missedPrices(run).map((price) => ({
    ...price,
    line: vendorLine(prices, price.question, run.voice),
  }));
  const total = run.questions.length;
  const isLow = window.height < 700;
  const isPerfect = missed.length === 0;
  const isMany = missed.length > 2;
  const listScrolls = isMany && !isLow;
  const inside = ((drillWidth(window) - 16) / 2 - 2 * byWindow(window, cardPadding)) * window.scale;
  const words = missed.map(({ line }) => largestWord(line, inside, window.scale));
  const shared = Math.min(...words.filter((word) => word >= 20 * window.scale));

  useEffect(() => title.current?.focus({ preventScroll: true }), []);
  const doneIsFirst = isPerfect || rest !== undefined;
  const enter = doneIsFirst ? onClose : onRetry;
  useStageKeys({ Escape: onClose, Enter: enter }, useLateEnter(motion));

  function scrollList(event: KeyboardEvent) {
    const { current } = list;
    if (current === null || !listScrolls || isInside(current, event.target)) return;
    const by = scrollSteps[event.key];
    if (by === undefined) return;
    event.preventDefault();
    current.scrollBy({ top: by * current.clientHeight });
  }

  return (
    <main
      onKeyDown={scrollList}
      className="flex h-dvh scroll-pb-36 flex-col overflow-y-auto bg-background px-10 pt-5 text-foreground snug:px-14 grand:px-22"
    >
      <div
        className={cn(
          "flex w-full max-w-415 flex-1 flex-col",
          listScrolls ? "min-h-0" : "shrink-0",
        )}
      >
        {isMany ? <div className="h-4 shrink-0" /> : <div className="flex-1" />}
        <Score
          correct={total - missed.length}
          total={total}
          size={
            isPerfect
              ? byWindow(window, [240, 330, 380, 460])
              : isMany || isLow
                ? 104
                : byWindow(window, [112, 136, 168, 208])
          }
          heading={title}
          text={byWindow(window, [26, 28, 34, 40]) + (isPerfect ? 8 : 0)}
          gap={byWindow(window, [16, 20, 24, 28])}
        />
        <div
          className="shrink-0"
          style={{
            height: rem(
              isPerfect
                ? byWindow(window, [48, 56, 72, 88])
                : isMany || isLow
                  ? 18
                  : byWindow(window, [28, 28, 40, 52]),
            ),
          }}
        />
        <RunDashes
          width={drillWidth(window)}
          stroke={byWindow(window, isPerfect ? [24, 30, 34, 44] : [16, 20, 24, 30])}
          ball={byWindow(window, isPerfect ? [38, 46, 54, 70] : [24, 30, 34, 44])}
          total={total}
          done={total}
          missed={new Set(missed.map(({ index }) => index))}
          labelOf={
            isPerfect || isMany || isLow
              ? undefined
              : (index) => <Baht amount={run.questions[index]?.amount ?? 0} />
          }
        />
        <div className={isPerfect ? "flex-2" : isMany ? "h-5.5 shrink-0" : "flex-1"} />
        {!isPerfect && (
          <section
            aria-labelledby={missedId}
            className={cn("relative flex flex-col", listScrolls ? "min-h-0 flex-1" : "shrink-0")}
          >
            <div className="flex shrink-0 items-center gap-3.5 pb-3">
              <h2 id={missedId} className="text-ui-lead font-medium">
                Missed · {missed.length}
              </h2>
              {missed.some(({ line }) => line.clip?.source === "preview") && (
                <p className="text-ui-sm text-muted-foreground grand:text-ui-md">AI voice</p>
              )}
            </div>
            <ul
              ref={list}
              data-slot="missed-prices"
              className={cn(
                "grid grid-cols-2 gap-4",
                listScrolls &&
                  "min-h-0 flex-1 scroll-py-2 content-start overflow-y-auto overscroll-contain pb-14",
              )}
            >
              {missed.map((price, place) => (
                <li key={price.question.id} className="min-w-0">
                  <MissedCard
                    price={price}
                    line={price.line}
                    sum={numberSum(price.line, price.question.amount, prices)}
                    word={Math.min(shared, words[place] ?? shared)}
                    playback={playbackOf(price.question.id)}
                    onToggle={() => toggle(price.question.id, price.line.clip?.url)}
                    motion={motion}
                  />
                </li>
              ))}
            </ul>
            {listScrolls && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-linear-to-b from-transparent to-background"
              />
            )}
          </section>
        )}
        {!isPerfect && (
          <div
            className="shrink-0"
            style={{ height: rem(isMany ? (isLow ? 40 : 12) : byWindow(window, [22, 26, 34, 44])) }}
          />
        )}
      </div>
      <div
        data-slot="screen-footer"
        className="sticky bottom-0 flex w-full max-w-415 shrink-0 items-center gap-2 bg-background pb-9"
      >
        {isMany && isLow && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-full h-10 bg-linear-to-b from-transparent to-background"
          />
        )}
        <div className="flex h-21 shrink-0 items-center gap-2">
          {!doneIsFirst && onRetry && (
            <button
              type="button"
              data-practice=""
              onClick={unlessDoubleTap(onRetry)}
              aria-keyshortcuts="Enter"
              className={stagePill}
            >
              Try {missed.length} again
              <KeyHint>Enter</KeyHint>
            </button>
          )}
          <ExitLink
            exit={exit}
            onClick={keepOnDoubleTap}
            className={doneIsFirst ? stagePill : stageQuiet}
            {...(doneIsFirst && { "aria-keyshortcuts": "Enter" })}
          >
            Done
            {doneIsFirst && <KeyHint>Enter</KeyHint>}
          </ExitLink>
          {rest && (
            <button
              type="button"
              data-practice=""
              onClick={unlessDoubleTap(rest.onGoOn)}
              className={stageQuiet}
            >
              Go on with price {rest.next}
            </button>
          )}
          {isPerfect && onAgain && (
            <button
              type="button"
              data-practice=""
              onClick={unlessDoubleTap(onAgain)}
              className={stageQuiet}
            >
              Go again
            </button>
          )}
        </div>
        <StageClipError playback={playback} />
      </div>
    </main>
  );
}

const cardPadding = [22, 26, 28, 34] as const;

const scrollSteps: Readonly<Record<string, number>> = {
  ArrowDown: 0.25,
  ArrowUp: -0.25,
  PageDown: 0.9,
  PageUp: -0.9,
};

interface ScoreProps {
  correct: number;
  total: number;
  /** The size of the number, of the words beside it, and the space between them, in frame px. */
  size: number;
  text: number;
  gap: number;
  heading: RefObject<HTMLHeadingElement | null>;
}

function Score({ correct, total, size, text, gap, heading }: ScoreProps) {
  return (
    <h1
      ref={heading}
      tabIndex={-1}
      data-slot="price-score"
      className="flex shrink-0 items-baseline font-medium whitespace-nowrap outline-none"
      style={{ columnGap: rem(gap), marginLeft: rem(-size * (correct > 0 ? 0.03 : 0.06)) }}
    >
      <span
        className="tracking-[-0.05em]"
        style={{ fontSize: rem(size), lineHeight: rem(Math.round(size * 0.86)) }}
      >
        {correct}
      </span>
      <span
        className={text >= 40 ? "tracking-[-0.03em]" : "tracking-[-0.02em]"}
        style={{ fontSize: rem(text), lineHeight: rem(Math.round(text * 1.2)) }}
      >
        {" "}
        of {total} heard right
      </span>
    </h1>
  );
}

interface MissedCardProps {
  price: MissedPrice;
  line: SpokenLine;
  sum: NumberSum | undefined;
  /** The word size in px. */
  word: number;
  playback: ClipPlayback;
  onToggle: () => void;
  motion?: RideMotion | undefined;
}

function MissedCard({
  price: { question, picked },
  line,
  sum,
  word,
  playback,
  onToggle,
  motion,
}: MissedCardProps) {
  const ride = useBallRide({ playback, line, motion });
  const size = lineSize(word);
  const isPlaying = playback.status === "playing";
  const window = useStageWindow();
  const [widths, setWidths] = useState<readonly number[]>([]);
  const numbers = useMemo(() => {
    const starts = new Set(numberWords(line).map(({ from }) => from));
    return lineWords(line).map(({ from, meaning = "" }) => (starts.has(from) ? meaning : ""));
  }, [line]);
  return (
    <button
      type="button"
      data-practice=""
      aria-label={`Play: It was ${question.amount} baht. You picked ${picked} baht.${sum === undefined ? "" : ` ${sum.parts} = ${sum.amount}.`}`}
      aria-pressed={isPlaying}
      onClick={onToggle}
      className="flex w-full flex-col rounded-[1.75rem] bg-card px-5.5 pt-4.5 pb-3 text-left text-card-foreground transition-[scale,background-color] duration-120 ease-settle [--background:var(--card)] active:scale-98 snug:px-6.5 snug:pt-5.5 snug:pb-4 roomy:px-7 roomy:pt-6 roomy:pb-4.5 grand:px-8.5 grand:pt-7.5 grand:pb-6 focus-visible:-outline-offset-2 motion-reduce:active:scale-100"
    >
      <span className="flex h-7 w-full items-center gap-3.5 snug:h-8 roomy:h-8.5 grand:h-10">
        <span className="text-[1.375rem] leading-7 font-medium tracking-[-0.02em] snug:text-[1.5rem] snug:leading-8 roomy:text-ui-xl grand:text-ui-xl-wide">
          It was <Baht amount={question.amount} />
        </span>
        <span className="text-ui-sm text-muted-foreground grand:text-ui-md">
          You picked {formatBaht(picked)}
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="ml-auto size-6 shrink-0"
          fill="currentColor"
        >
          {isPlaying ? (
            <rect x="6" y="6" width="12" height="12" rx="2" />
          ) : (
            <path
              d="M8 5.5v13l10.5-6.5z"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinejoin="round"
            />
          )}
        </svg>
      </span>
      <span
        aria-hidden="true"
        ref={ride.phrase}
        data-ride={ride.phase}
        className="relative mt-2 block snug:mt-2.5 roomy:mt-3.5 grand:mt-4.5"
      >
        <TextRuler texts={numbers} className={markedType} onWidths={setWidths} />
        <WordRow
          syllables={line.syllables}
          size={size}
          ride={ride}
          isFirst={false}
          meanings={
            sum && {
              texts: numbers,
              places: placeMeanings(
                line.syllables,
                word,
                { widths, gap: meaningGap },
                Number.POSITIVE_INFINITY,
              ),
              marks: numbers.map(() => true),
              scale: window.scale,
            }
          }
        />
        <RidingBall ride={ride} size={size} />
      </span>
      {sum?.isPlain === false && <PriceSum sum={sum} className="pt-1" />}
    </button>
  );
}

/** The largest word size in px that fits the card, with some room for number words with a wide meaning. */
function largestWord(line: SpokenLine, inside: number, scale: number): number {
  const width = inside - numberWords(line).length * 24 * scale;
  return largestFitting(line.syllables, width, 60 * scale, smallestWord) ?? smallestWord;
}

const smallestWord = 14;

function isInside(element: Element, target: EventTarget): boolean {
  return target instanceof Node && element.contains(target);
}
