import type { Voice } from "@streetthai/content";
import type { ReactNode } from "react";
import { PoliteQuestion } from "../learner/polite-question.tsx";

export interface HomeHeaderProps {
  /** Whether the Learner has never chosen a polite word, so that Home asks for it. */
  asksVoice: boolean;
  onVoiceChange: (voice: Voice) => void;
  /** A note that stands there for a while. */
  children?: ReactNode;
}

/** The top line of Home on a desktop. It keeps its place while it is empty, so that nothing moves. */
export function HomeHeader({ asksVoice, onVoiceChange, children }: HomeHeaderProps) {
  return (
    <div className="flex min-h-11 shrink-0 flex-wrap items-center gap-x-6">
      <h1 tabIndex={-1} className="sr-only">
        StreetThai
      </h1>
      {children}
      {asksVoice && <PoliteQuestion onChoose={onVoiceChange} />}
    </div>
  );
}
