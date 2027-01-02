import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { cn } from "../../lib/utils.ts";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { ExitLink } from "../price-drill/exit-link.tsx";
import { pillLook, PriceScreenFrame } from "../price-drill/price-question-screen.tsx";
import type { PricesExit } from "../price-drill/prices-search.ts";
import { TopicPicture } from "../topics/topic-picture.tsx";
import { stagePill, stageQuiet, stageTitle } from "./answer-end-stage.tsx";
import { answersPicture, answersTitle, opensLater } from "./answers-words.ts";
import { useWayOn } from "./use-way-on.ts";

export interface AnswersLaterProps {
  exit: PricesExit;
  /** How many phrases the Learner met. */
  met: number;
}

/** Listen to answers on a phone while the Learner met too few phrases: what it is, and the way on. */
export function AnswersLater({ exit, met }: AnswersLaterProps) {
  const wayOn = useWayOn();
  return (
    <PriceScreenFrame
      exit={exit}
      footer={
        <div className="pb-1.5">
          <Link to={wayOn.to} className={pillLook}>
            {wayOn.words}
          </Link>
        </div>
      }
    >
      <section className="flex flex-1 flex-col justify-center px-6 py-6">
        <TopicPicture
          topic={answersPicture}
          drawing="large"
          className="aspect-square h-auto w-40 max-w-full rounded-[40px] [@media(height<30rem)]:hidden"
        />
        <h1 className="pt-7 text-ui-xl font-medium">{answersTitle}</h1>
        <p className="pt-2 text-ui-lead text-pretty text-muted-foreground">{opensLater(met)}</p>
      </section>
    </PriceScreenFrame>
  );
}

export interface AnswersLaterStageProps extends AnswersLaterProps {
  /** Leaves as `exit` does, for Escape. */
  onClose: () => void;
}

/** The same on a desktop: the picture beside the words, in the middle of the stage. */
export function AnswersLaterStage({ exit, met, onClose }: AnswersLaterStageProps) {
  const navigate = useNavigate();
  const wayOn = useWayOn();
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus({ preventScroll: true }), []);
  useStageKeys({ Escape: onClose, Enter: () => void navigate({ to: wayOn.to }) });
  return (
    <main className="flex h-dvh overflow-y-auto bg-background px-10 py-12 text-foreground snug:px-14 grand:px-22">
      <div className="m-auto flex items-center gap-12 roomy:gap-16">
        <TopicPicture
          topic={answersPicture}
          drawing="large"
          className="size-60 rounded-[56px] roomy:size-72 roomy:rounded-[64px]"
        />
        <div className="max-w-130 min-w-0">
          <h1 ref={title} tabIndex={-1} className={stageTitle}>
            {answersTitle}
          </h1>
          <p className="pt-3 text-ui-lead-lg text-pretty text-muted-foreground">
            {opensLater(met)}
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-9">
            <Link
              to={wayOn.to}
              aria-keyshortcuts="Enter"
              className={cn(stagePill, "w-auto px-8 snug:w-auto roomy:w-auto grand:w-auto")}
            >
              {wayOn.words}
              <KeyHint>Enter</KeyHint>
            </Link>
            <ExitLink exit={exit} aria-keyshortcuts="Escape" className={cn(stageQuiet, "gap-2.5")}>
              Back
              <KeyHint>Esc</KeyHint>
            </ExitLink>
          </div>
        </div>
      </div>
    </main>
  );
}
