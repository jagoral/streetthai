import { useEffect, useId, useRef } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { ExitLink } from "../price-drill/exit-link.tsx";
import {
  PillButton,
  pillLook,
  QuietButton,
  quietLook,
} from "../price-drill/price-question-screen.tsx";
import type { PricesExit } from "../price-drill/prices-search.ts";
import { answersToHear, countsOf, lineOf, missedAnswers, type AnswerRun } from "./answer-run.ts";
import { againLabel, endNote, endTitle } from "./answers-words.ts";
import { usePeek } from "./use-peek.ts";
import { keepOnDoubleTap, MissedAnswers, RunBars, unlessDoubleTap } from "./missed-answers.tsx";

export interface AnswerEndProps {
  run: AnswerRun;
  audio: AudioPlayer;
  exit: PricesExit;
  /** Asks the missed answers again. */
  onRetry: () => void;
  /** Starts a run with other answers. Without one it is not offered. */
  onAgain: (() => void) | undefined;
  /** Whether that run asks about a phrase that was not asked before. Then it is the way on, and not Done. */
  hasNew: boolean;
  motion?: RideMotion | undefined;
}

/**
 * The end of a run on a phone: the title says how many answers to hear again, and each of them is a row that
 * plays it. There is no score. With many of them the page scrolls behind the buttons.
 */
export function AnswerEndScreen({
  run,
  audio,
  exit,
  onRetry,
  onAgain,
  hasNew,
  motion,
}: AnswerEndProps) {
  const titleId = useId();
  const title = useRef<HTMLHeadingElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const shift = usePeek(list);
  const missed = missedAnswers(run);
  const isUnderstood = missed.length === 0;
  const answers = answersToHear(run);
  const counts = countsOf(run);
  const note = endNote(counts);

  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, []);

  return (
    <ScreenFrame
      slot="answer-end"
      className="@container"
      headerClassName="hidden"
      footerClassName="@max-[12rem]:static scroll-fade-bottom z-1 flex flex-col gap-2 bg-background px-6 pt-4 pb-[max(40px,env(safe-area-inset-bottom,0px))]"
      footer={
        isUnderstood ? (
          <>
            {onAgain !== undefined && hasNew && (
              <PillButton onClick={unlessDoubleTap(onAgain)}>{againLabel(hasNew)}</PillButton>
            )}
            <ExitLink
              exit={exit}
              onClick={keepOnDoubleTap}
              className={onAgain !== undefined && hasNew ? quietLook : pillLook}
            >
              Done
            </ExitLink>
            {onAgain !== undefined && !hasNew && (
              <QuietButton onClick={unlessDoubleTap(onAgain)}>{againLabel(hasNew)}</QuietButton>
            )}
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
      <div
        className="flex flex-1 flex-col px-6"
        style={{ paddingTop: `calc(4.25rem - ${shift}px)` }}
      >
        <h1 ref={title} id={titleId} tabIndex={-1} className="text-ui-xl font-medium outline-none">
          {endTitle(counts)}
        </h1>
        {note !== undefined && <p className="pt-1 text-ui-md text-muted-foreground">{note}</p>}
        <RunBars run={run} className="mt-6 h-2 gap-2" />
        {answers.length > 0 && (
          <div ref={list} className="flex flex-1 flex-col justify-center py-6">
            {answers.some((answer) => lineOf(answer).clip?.source === "preview") && (
              <p className="pb-2 text-ui-sm text-muted-foreground">Preview Audio</p>
            )}
            <MissedAnswers labelledBy={titleId} answers={answers} audio={audio} motion={motion} />
          </div>
        )}
      </div>
    </ScreenFrame>
  );
}
