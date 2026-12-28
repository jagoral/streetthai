import type { Voice } from "@streetthai/content";
import type { ReactNode } from "react";
import { PoliteQuestion } from "../learner/polite-question.tsx";
import type { DayStep } from "./day-step.ts";
import { DayStepsLine } from "./day-steps-list.tsx";

export interface HomeHeaderProps {
  /** Whether the Learner has never chosen a polite word, so that Home asks for it. */
  asksVoice: boolean;
  onVoiceChange: (voice: Voice) => void;
  /** The program of today. */
  steps: readonly DayStep[];
  /** The way to another Topic, at the right. */
  chooseTopic: ReactNode;
  /** A note that stands there for a while. */
  children?: ReactNode;
}

/** The top of Home on a desktop: the program of today, and a note or a question while there is one. */
export function HomeHeader({
  asksVoice,
  onVoiceChange,
  steps,
  chooseTopic,
  children,
}: HomeHeaderProps) {
  return (
    <div className="flex min-h-11 shrink-0 items-start gap-x-6">
      <h1 tabIndex={-1} className="sr-only">
        StreetThai
      </h1>
      <div className="flex min-h-11 min-w-0 flex-1 flex-wrap items-center gap-x-6 gap-y-1">
        {steps.length > 0 && <DayStepsLine steps={steps} />}
        {children}
        {asksVoice && <PoliteQuestion onChoose={onVoiceChange} />}
      </div>
      {chooseTopic}
    </div>
  );
}
