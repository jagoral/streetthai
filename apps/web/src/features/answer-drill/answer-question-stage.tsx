import { sentenceStarts, type PhraseLine, type Voice } from "@streetthai/content";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { CloseIcon } from "../../components/close-icon.tsx";
import { PlayButton } from "../../components/play-button.tsx";
import { cn } from "../../lib/utils.ts";
import { browserMotion, type RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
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
import { StageClipError } from "../phrases/phrase-stage.tsx";
import { useWordMeanings } from "../phrases/word-meanings.ts";
import { bendLine } from "../price-drill/bend-line.ts";
import { ExitLink } from "../price-drill/exit-link.tsx";
import { hopLine } from "../price-drill/hop-line.tsx";
import { byWindow, rem } from "../price-drill/price-sizes.ts";
import type { PricesExit } from "../price-drill/prices-search.ts";
import { RunDashes } from "../price-drill/run-dashes.tsx";
import { SoundLine, soundLineSize, useLineSound } from "../price-drill/sound-line.tsx";
import { useHeard, useLostEnd, useStoppedClip } from "../price-drill/use-heard.ts";
import { choiceState, choiceWords, PickNow, type ChoiceState } from "./answer-choices.tsx";
import { stagePill, stageQuiet, stageTitle } from "./answer-end-stage.tsx";
import { lineOf, type AskedAnswer } from "./answer-run.ts";
import {
  asks,
  choicesName,
  howItWorks,
  leadIn,
  spokenResult,
  theyAnswered,
} from "./answers-words.ts";
import { OwnLine } from "./own-line.tsx";
import { useSlowerEnd, useSlowReplay } from "./use-slow-replay.ts";
import { CheckIcon } from "./check-icon.tsx";

export interface AnswerQuestionStageProps {
  question: AskedAnswer;
  /** What the Learner says first, which shows after the pick. */
  own: PhraseLine;
  index: number;
  total: number;
  onVoiceChange: (voice: Voice) => void;
  audio: AudioPlayer;
  /** What the Learner reads under the words after the pick, such as why the polite word is another one. */
  note?: string | undefined;
  pick: string | undefined;
  onPick: (meaning: string) => void;
  onNext: () => void;
  /** Leaves out an answer whose clip cannot play. */
  onSkip: () => void;
  exit: PricesExit;
  /** Leaves as `exit` does, for Escape. */
  onClose: () => void;
  /** Plays the clip as soon as the question opens. */
  playAtOnce: boolean;
  motion?: RideMotion | undefined;
}

/**
 * One answer on a desktop. It works as on the phone: the phrase stays the title, the choices and their number
 * keys wait until the clip was heard once, and after the pick each word shows its meaning. Key it by the question.
 */
export function AnswerQuestionStage({
  question,
  own,
  index,
  total,
  onVoiceChange,
  audio,
  note,
  pick,
  onPick,
  onNext,
  onSkip,
  exit,
  onClose,
  playAtOnce,
  motion = browserMotion,
}: AnswerQuestionStageProps) {
  const { said, meaning, choices, voice } = question;
  const line = lineOf(question);
  const window = useStageWindow();
  const [plays, setPlays] = useState(playAtOnce);
  const heard = useHeard();
  const isAnswered = pick !== undefined;
  const slow = useSlowReplay();
  const playback = useClipPlayback({
    audio,
    url: line.clip?.url,
    ...slow.options,
    autoPlay: plays || slow.options.autoPlay,
    onEnd: heard.hear,
  });
  const sound = useLineSound(playback, motion);
  useSlowerEnd(slow, playback.status);
  const ride = useBallRide({ playback, line, motion });
  const meanings = useWordMeanings(line);
  const sentences = useMemo(() => sentenceStarts(line), [line]);
  const area = useRef<HTMLElement>(null);
  const result = useRef<HTMLParagraphElement>(null);
  const answered = useRef<HTMLDivElement>(null);
  const bend = useRef<(() => void) | undefined>(undefined);
  const titleId = useId();
  const taskId = useId();
  const isFailed = playback.status === "failed";
  const mayPick = heard.isHeard && !isAnswered;

  useLostEnd({
    ...heard,
    isSounding: sound.isSounding,
    clipTime: playback.clipTime,
    motion,
  });
  useStoppedClip(heard, playback.status);

  useEffect(() => {
    (isAnswered ? result : area).current?.focus({ preventScroll: true });
  }, [isAnswered]);

  useEffect(() => () => bend.current?.(), []);

  function choose(picked: string | undefined) {
    if (!mayPick || picked === undefined) return;
    onPick(picked);
    if (answered.current === null) return;
    bend.current = bendLine({
      stage: answered.current,
      from: soundLineSize(answered.current.clientWidth),
      scale: 1,
      motion,
    });
  }

  function changeVoice(next: Voice) {
    bend.current?.();
    setPlays(!isAnswered);
    slow.rest();
    onVoiceChange(next);
  }

  const pickKeys = mayPick
    ? Object.fromEntries(
        choices.map((choice, place) => [`${place + 1}`, () => choose(choice)] as const),
      )
    : {};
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
          width={byWindow(window, [200, 240, 280, 320])}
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
        <div className="flex shrink-0 items-baseline gap-4 text-muted-foreground">
          <p className="text-ui-lead">{leadIn(question)}</p>
          <p className="min-h-5 text-ui-sm grand:text-ui-md">
            {line.clip?.source === "preview" && "AI voice"}
          </p>
        </div>
        <h1 id={titleId} className={cn("mt-1", stageTitle)}>
          {said}
        </h1>
        {isAnswered && (
          <OwnLine line={own} lead={leadIn(question)} said={said} audio={audio} onStage />
        )}
        <div
          ref={answered}
          className="flex flex-1 shrink-0 flex-col justify-center py-4"
          style={{ minHeight: rem(hopLine(window).height) }}
        >
          {isAnswered ? (
            <>
              <p className="pb-2 text-ui-md text-muted-foreground grand:text-ui-lead">
                {theyAnswered}
              </p>
              <StageWords
                syllables={line.syllables}
                thai={line.thai}
                largest={byWindow(window, [64, 72, 84, 96])}
                largestInTwoRows={46}
                smallest={28}
                sentences={sentences}
                meanings={meanings}
                ride={ride}
                centred
              />
            </>
          ) : (
            <SoundLine
              isWaiting={playback.status === "playing" && !sound.isSounding}
              sound={sound}
            />
          )}
        </div>
        {isAnswered && note !== undefined && (
          <p className="shrink-0 pb-4 text-ui-md text-muted-foreground grand:text-ui-lead">
            {note}
          </p>
        )}
        <p
          ref={result}
          id={taskId}
          tabIndex={-1}
          className="shrink-0 pb-3 text-ui-lead font-medium outline-none"
        >
          {isAnswered ? (
            <>
              <span aria-hidden="true">{pick === meaning ? "Right" : "Not quite"}</span>
              <span className="sr-only">{spokenResult(meaning, pick)}</span>
            </>
          ) : index === 0 && !playAtOnce ? (
            howItWorks
          ) : (
            asks
          )}
        </p>
        <div
          role="group"
          aria-labelledby={isAnswered ? undefined : taskId}
          aria-label={isAnswered ? choicesName : undefined}
          className="flex shrink-0 gap-4"
        >
          {choices.map((choice, place) => (
            <ChoiceTile
              key={choice}
              meaning={choice}
              place={place + 1}
              state={choiceState(choice, meaning, pick, !heard.isHeard)}
              onPick={() => choose(choice)}
            />
          ))}
        </div>
        <PickNow mayPick={mayPick} />
        <div
          data-slot="screen-footer"
          className="sticky bottom-0 shrink-0 bg-background pt-5.5 pb-9 snug:pt-6.5 roomy:pt-7.5 grand:pt-10"
        >
          <StagePlayer
            play={
              <PlayButton
                playback={playback}
                label={`Play the answer, ${voice} voice`}
                size="stage"
                quiet={isAnswered}
                ride={{
                  home: ride.home,
                  ballIsOut: isAnswered ? ride.ballIsOut : sound.ballIsOut,
                }}
              />
            }
          >
            <StageSlower slower={slow.isSlower} onSlowerChange={slow.onSlowerChange} />
            {isAnswered && (
              <button
                type="button"
                data-practice=""
                onClick={onNext}
                aria-keyshortcuts="Enter"
                className={stagePill}
              >
                Next
                <KeyHint>Enter</KeyHint>
              </button>
            )}
            {isFailed && (
              <div className="max-w-110 snug:max-w-120 grand:max-w-130">
                <StageClipError playback={playback} />
              </div>
            )}
            {isFailed && !isAnswered && (
              <button type="button" onClick={onSkip} className={stageQuiet}>
                Skip
              </button>
            )}
          </StagePlayer>
        </div>
      </section>
    </main>
  );
}

interface ChoiceTileProps {
  meaning: string;
  /** The number key that picks it. */
  place: number;
  state: ChoiceState;
  onPick: () => void;
}

function ChoiceTile({ meaning, place, state, onPick }: ChoiceTileProps) {
  const { spoken, said } = choiceWords[state];
  const isLive = state === "live";
  return (
    <button
      type="button"
      data-option={isLive ? "over-clip" : undefined}
      data-result={state}
      aria-label={`${meaning}${spoken}`}
      aria-disabled={!isLive}
      aria-keyshortcuts={isLive ? `${place}` : undefined}
      onClick={isLive ? onPick : undefined}
      className={cn(
        "flex min-h-29 min-w-0 flex-1 basis-0 flex-col justify-between gap-3 rounded-[1.75rem] px-5.5 pt-4 pb-4.5 text-left transition-[background-color,color,opacity,scale] duration-150 ease-settle roomy:min-h-34 grand:min-h-40 grand:px-7.5 grand:pt-6 grand:pb-6 forced-colors:outline-1 forced-colors:-outline-offset-1",
        looks[state],
      )}
    >
      <span className="flex h-6.5 w-full shrink-0 items-center justify-between text-ui-md">
        <span className={state === "right" ? "font-medium" : "text-muted-foreground"}>{said}</span>
        {isLive && <KeyHint>{`${place}`}</KeyHint>}
        {state === "right" && <CheckIcon />}
        {state === "picked" && <CloseIcon className="size-6" />}
      </span>
      <span className="text-[1.375rem] leading-7 text-balance font-medium tracking-[-0.01em] snug:text-[1.5rem] snug:leading-7.5 grand:text-ui-xl-wide">
        {meaning}
      </span>
    </button>
  );
}

const looks = {
  dim: "bg-card text-card-foreground opacity-65",
  live: "bg-card text-card-foreground hover:bg-muted active:scale-98 motion-reduce:active:scale-100",
  right: "bg-secondary text-secondary-foreground",
  picked: "bg-card text-card-foreground",
  out: "bg-card text-muted-foreground",
} as const satisfies Record<ChoiceState, string>;
