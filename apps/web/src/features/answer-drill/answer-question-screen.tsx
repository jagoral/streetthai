import type { PhraseLine } from "@streetthai/content";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { PlayButton } from "../../components/play-button.tsx";
import { SlowerToggle } from "../../components/slower-toggle.tsx";
import { browserMotion, type RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { cn } from "../../lib/utils.ts";
import { StageSlower } from "../../stage/stage-controls.tsx";
import { PhraseWarning } from "../phrases/phrase-warning.tsx";
import { bendLine } from "../price-drill/bend-line.ts";
import type { PricesExit } from "../price-drill/prices-search.ts";
import {
  PillButton,
  PriceScreenFrame,
  QuietButton,
  SoundOffIcon,
  TryAgainButton,
} from "../price-drill/price-question-screen.tsx";
import { SilentHint } from "../price-drill/silent-hint.tsx";
import { SoundLine, soundLineSize } from "../price-drill/sound-line.tsx";
import { useFirstHearing } from "../price-drill/use-first-hearing.ts";
import { AnswerChoices, PickNow } from "./answer-choices.tsx";
import { lineOf, type AskedAnswer } from "./answer-run.ts";
import { AnswerWords } from "./answer-words.tsx";
import {
  asks,
  couldNotPlay,
  howItWorks,
  leadIn,
  spokenResult,
  theyAnswered,
} from "./answers-words.ts";
import { OwnLine } from "./own-line.tsx";
import { useSlowerEnd, useSlowReplay } from "./use-slow-replay.ts";

export interface AnswerQuestionScreenProps {
  question: AskedAnswer;
  /** What the Learner says first, which shows after the pick. */
  own: PhraseLine;
  position: number;
  total: number;
  audio: AudioPlayer;
  exit: PricesExit;
  /** What the Learner reads under the words after the pick, such as why the polite word is another one. */
  note?: string | undefined;
  pick: string | undefined;
  onPick: (meaning: string) => void;
  onNext: () => void;
  /** Leaves out an answer whose clip cannot play. */
  onSkip: () => void;
  /** Plays the clip a moment after the question opens. */
  playsByItself: boolean;
  motion?: RideMotion | undefined;
}

/**
 * One answer on a phone. The phrase that the Learner says stays the title all the time. Before the pick the
 * answer is a thin straight line, and nothing of its words is in the page. The choices wait until the clip was heard
 * once, and then come into sight where large text had pushed them down. After the pick the line bends into the strokes, each word gets its meaning, and Play opens into
 * Next with a small Play beside it, and the own line of the Learner shows under the title. A failed clip changes the buttons, and the one in their place takes the
 * focus. After a wrong pick both choices come into sight, and the right one when there is no room for both. Key it by
 * the question.
 */
export function AnswerQuestionScreen({
  question,
  own,
  position,
  total,
  audio,
  exit,
  note,
  pick,
  onPick,
  onNext,
  onSkip,
  playsByItself,
  motion = browserMotion,
}: AnswerQuestionScreenProps) {
  const { said, meaning, choices, voice } = question;
  const line = lineOf(question);
  const url = line.clip?.url ?? "";
  const isAnswered = pick !== undefined;
  const slow = useSlowReplay();
  const { playback, sound, isHeard, play } = useFirstHearing({
    audio,
    url,
    playsByItself,
    stopCounts: true,
    replay: slow.options,
    motion,
  });
  useSlowerEnd(slow, playback.status);
  const ride = useBallRide({ playback, line, motion });
  const [isCrowded, setIsCrowded] = useState(false);
  const area = useRef<HTMLElement>(null);
  const result = useRef<HTMLParagraphElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const largeResult = useRef<HTMLParagraphElement>(null);
  const answered = useRef<HTMLDivElement>(null);
  const bend = useRef<(() => void) | undefined>(undefined);
  const titleId = useId();
  const taskId = useId();
  const isFailed = playback.status === "failed";
  const isSilent = isFailed && !isAnswered;
  const mayBeSilent = position === 1 && !playsByItself && !isHeard && sound.isSounding;
  const playLabel = `Play the answer, ${voice} voice`;
  const slower = { slower: slow.isSlower, onSlowerChange: slow.onSlowerChange };

  useLayoutEffect(() => {
    (isAnswered ? result : area).current?.focus({ preventScroll: true });
    const { current: words } = answered;
    if (!isAnswered || words === null) {
      window.scrollTo(0, 0);
      return;
    }
    showResult();
    const observer = new ResizeObserver(showResult);
    observer.observe(words);
    return () => observer.disconnect();
  }, [isAnswered, isCrowded]);

  useEffect(() => {
    if (!isHeard || isAnswered) return;
    const buttons = foot.current?.getBoundingClientRect();
    const task = result.current?.getBoundingClientRect();
    const [first, last] = ["first", "last"].map((place) =>
      area.current?.querySelector(`[data-result]:${place}-child`)?.getBoundingClientRect(),
    );
    if (buttons === undefined || task === undefined || first === undefined) return;
    if (last === undefined || last.bottom <= buttons.top) return;
    window.scrollBy({
      top: Math.max(task.top - spaceInSight, first.bottom - buttons.top + spaceInSight),
      behavior: motion.reduced() ? "instant" : "smooth",
    });
  }, [isAnswered, isHeard, motion]);

  useEffect(() => {
    if (document.activeElement !== document.body) return;
    const buttons = [...(foot.current?.querySelectorAll("button") ?? [])];
    (isAnswered ? buttons.at(-1) : buttons[0])?.focus({ preventScroll: true });
  }, [isAnswered, isFailed]);

  useEffect(() => () => bend.current?.(), []);

  /**
   * Runs again when the words get their size, because they move the choices down. On a low screen, and where the page
   * does not fit, the line of the Learner goes under the choices, so that the words of the answer stay
   * in sight. The page scrolls in the same update, so the result is never out of sight in between.
   */
  function showResult() {
    const { documentElement: screen } = document;
    const isLow = window.matchMedia("(height < 43.5rem)").matches;
    if (isLow || screen.scrollHeight > screen.clientHeight) setIsCrowded(true);
    const { current: large } = largeResult;
    if (large !== null && large.offsetParent !== null) large.scrollIntoView({ block: "start" });
    else
      for (const state of ["picked", "right"])
        area.current
          ?.querySelector(`[data-result="${state}"]`)
          ?.scrollIntoView({ block: "nearest" });
  }

  function choose(picked: string) {
    onPick(picked);
    if (answered.current === null) return;
    bend.current = bendLine({
      stage: answered.current,
      from: soundLineSize(answered.current.clientWidth),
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
          <div ref={foot} key="silent" className="flex flex-col gap-2 pb-1.5">
            <PillButton onClick={play}>Try again</PillButton>
            <QuietButton onClick={onSkip}>Skip</QuietButton>
          </div>
        ) : isAnswered ? (
          <div
            ref={foot}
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
              <SlowerToggle {...slower} />
            </div>
            <div className="motion-safe:animate-in motion-safe:duration-260 motion-safe:ease-settle motion-safe:fade-in-0 motion-safe:zoom-in-75">
              {isFailed ? (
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
            ref={foot}
            key="asked"
            className="scroll-fade-bottom relative grid min-h-23 grid-cols-[1fr_auto_1fr] items-center gap-5 @max-[10rem]:min-h-19 @max-[10rem]:[&_button]:size-15 @max-[10rem]:[&_svg]:size-7"
          >
            <div className="col-start-2">
              <PlayButton
                playback={{ ...playback, toggle: play }}
                label={playLabel}
                size="full"
                ride={{ home: ride.home, ballIsOut: sound.ballIsOut }}
              />
            </div>
            <div className="@max-[13rem]:hidden">
              <SlowerToggle {...slower} />
            </div>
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
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 pt-4">
          <p className="text-ui-md text-muted-foreground">{leadIn(question)}</p>
          <p className="min-h-5 text-ui-sm text-muted-foreground">
            {line.clip?.source === "preview" && !isSilent && "AI voice"}
          </p>
        </div>
        <h1
          id={titleId}
          className="text-[1.375rem] leading-[1.27] font-medium tracking-[-0.02em] @min-[15rem]:text-[1.625rem] @min-[20.5rem]:text-ui-xl"
        >
          {said}
        </h1>
        <PhraseWarning phrase={question} />
        {isAnswered && (
          <OwnLine
            line={own}
            lead={leadIn(question)}
            said={said}
            audio={audio}
            isLast={isCrowded}
          />
        )}
        {isAnswered && (
          <p
            ref={largeResult}
            data-slot="large-result"
            aria-hidden="true"
            className="scroll-mt-4 pt-3 text-ui-md font-medium @min-[15rem]:hidden"
          >
            {pick === meaning ? (
              "Right"
            ) : (
              <>
                Not quite. Answer:
                <span className="block text-ui-lead">{meaning}</span>
              </>
            )}
          </p>
        )}
        {isAnswered && (
          <div className="-mx-2 hidden pt-3 @max-[13rem]:block">
            <StageSlower {...slower} />
          </div>
        )}
        <div
          ref={answered}
          className="flex flex-1 flex-col justify-center py-6 [@media(height<43.5rem)]:py-3 motion-safe:**:data-[slot=tone-syllable-text]:animate-words-rise"
        >
          {isSilent ? (
            <div role="alert" className="flex flex-col gap-3.5">
              <SoundOffIcon />
              <p className="text-ui-lead-lg">{couldNotPlay}</p>
            </div>
          ) : isAnswered ? (
            <>
              <p className="pb-2 text-ui-md text-muted-foreground [@media(height<43.5rem)]:pb-1">
                {theyAnswered}
              </p>
              <AnswerWords line={line} largest={30} ride={ride} />
              {note !== undefined && (
                <p className="pt-4 text-ui-md text-muted-foreground [@media(height<43.5rem)]:pt-2 [@media(height<43.5rem)]:text-ui-sm">
                  {note}
                </p>
              )}
            </>
          ) : (
            <div className="relative">
              <SoundLine
                isWaiting={playback.status === "playing" && !sound.isSounding}
                sound={sound}
              />
              {mayBeSilent && <SilentHint place="under the line" />}
            </div>
          )}
        </div>
        {isAnswered && isFailed && (
          <p role="alert" className="sr-only">
            {couldNotPlay}
          </p>
        )}
        <p
          ref={result}
          id={taskId}
          tabIndex={-1}
          className={cn(
            "shrink-0 pb-2.5 text-ui-md font-medium outline-none",
            isAnswered && "[@media(height<43.5rem)]:pt-2",
          )}
        >
          {isAnswered ? (
            <>
              <span aria-hidden="true" className="@max-[15rem]:hidden">
                {pick === meaning ? "Right" : "Not quite"}
              </span>
              <span className="sr-only">{spokenResult(meaning, pick)}</span>
            </>
          ) : position === 1 && !playsByItself ? (
            howItWorks
          ) : (
            asks
          )}
        </p>
        <AnswerChoices
          labelledBy={isAnswered ? undefined : taskId}
          choices={choices}
          answer={meaning}
          pick={pick}
          isWaiting={!isHeard}
          onPick={choose}
        />
        <PickNow mayPick={isHeard && !isAnswered} />
      </section>
    </PriceScreenFrame>
  );
}

/** The space around the choices that the page scrolls into sight, in px. */
const spaceInSight = 8;
