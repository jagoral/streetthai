import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useId, useRef } from "react";
import { cn } from "../../lib/utils.ts";
import { browserMotion } from "../../ride/ride-motion.ts";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { ExitLink } from "../price-drill/exit-link.tsx";
import { useLateEnter } from "../price-drill/use-late-enter.ts";
import type { AnswerEndProps } from "./answer-end-screen.tsx";
import { answersToHear, countsOf, lineOf, missedAnswers } from "./answer-run.ts";
import { endNote, endTitle, moreAnswers } from "./answers-words.ts";
import { keepOnDoubleTap, MissedAnswers, RunBars, unlessDoubleTap } from "./missed-answers.tsx";
import { useWayOn } from "./use-way-on.ts";

export interface AnswerEndStageProps extends AnswerEndProps {
  /** Leaves as `exit` does, for Escape. */
  onClose: () => void;
}

/**
 * The end of a run on a desktop, with the missed answers as cards that play. Enter presses the filled button,
 * but not at once: the second press of a quick double press on the last Next must do nothing.
 */
export function AnswerEndStage({
  run,
  audio,
  exit,
  onRetry,
  onAgain,
  onClose,
  motion = browserMotion,
}: AnswerEndStageProps) {
  const navigate = useNavigate();
  const wayOn = useWayOn();
  const titleId = useId();
  const title = useRef<HTMLHeadingElement>(null);
  const missed = missedAnswers(run);
  const isUnderstood = missed.length === 0;
  const answers = answersToHear(run);
  const counts = countsOf(run);
  const note = endNote(counts);

  useEffect(() => title.current?.focus({ preventScroll: true }), []);
  const enter = !isUnderstood ? onRetry : (onAgain ?? (() => void navigate({ to: wayOn.to })));
  useStageKeys({ Escape: onClose, Enter: enter }, useLateEnter(motion));

  return (
    <main className="flex h-dvh scroll-pb-36 flex-col overflow-y-auto bg-background px-10 pt-22 text-foreground snug:px-14 grand:px-22">
      <div className="flex w-full max-w-415 flex-1 shrink-0 flex-col">
        <h1 ref={title} id={titleId} tabIndex={-1} className={stageTitle}>
          {endTitle(counts)}
        </h1>
        {note !== undefined && (
          <p className="pt-2 text-ui-lead text-muted-foreground grand:text-ui-lead-lg">{note}</p>
        )}
        <RunBars run={run} className="mt-8 h-5 gap-4 grand:h-6" />
        {answers.length > 0 && (
          <div className="flex flex-1 shrink-0 flex-col justify-center py-8">
            <p className="min-h-5 pb-3 text-ui-sm text-muted-foreground grand:text-ui-md">
              {answers.some((answer) => lineOf(answer).clip?.source === "preview") && "AI voice"}
            </p>
            <MissedAnswers
              labelledBy={titleId}
              answers={answers}
              audio={audio}
              onStage
              motion={motion}
            />
          </div>
        )}
      </div>
      <div
        data-slot="screen-footer"
        className="sticky bottom-0 z-1 flex w-full max-w-415 shrink-0 items-center gap-4 bg-background pt-2 pb-11"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-full h-10 bg-linear-to-b from-transparent to-background"
        />
        {!isUnderstood && (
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
        {isUnderstood && onAgain !== undefined && (
          <button
            type="button"
            data-practice=""
            onClick={unlessDoubleTap(onAgain)}
            aria-keyshortcuts="Enter"
            className={stagePill}
          >
            {moreAnswers}
            <KeyHint>Enter</KeyHint>
          </button>
        )}
        {isUnderstood && onAgain === undefined && (
          <Link
            to={wayOn.to}
            onClick={keepOnDoubleTap}
            aria-keyshortcuts="Enter"
            className={cn(stagePill, "w-auto px-8 snug:w-auto roomy:w-auto grand:w-auto")}
          >
            {wayOn.words}
            <KeyHint>Enter</KeyHint>
          </Link>
        )}
        <ExitLink exit={exit} onClick={keepOnDoubleTap} className={stageQuiet}>
          Done
        </ExitLink>
      </div>
    </main>
  );
}

/** The type of the title on a desktop. */
export const stageTitle =
  "shrink-0 text-[2.25rem] leading-[1.2] font-medium tracking-[-0.02em] outline-none snug:text-[2.5rem] snug:tracking-[-0.03em] roomy:text-[2.75rem] grand:text-[3.25rem]";

export const stagePill =
  "flex h-17 w-50 shrink-0 items-center justify-center gap-2.5 rounded-full bg-primary text-ui-lead font-medium text-primary-foreground transition-[scale] duration-120 ease-settle active:scale-96 snug:w-60 roomy:w-64 grand:w-70 motion-reduce:active:scale-100";

export const stageQuiet =
  "flex h-13 shrink-0 items-center rounded-full px-6 text-ui-lead font-medium transition-colors duration-120 hover:bg-muted";
