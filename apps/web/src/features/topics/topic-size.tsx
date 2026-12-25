import type { PhraseGate, TopicSummary } from "@streetthai/content";
import type { ReactNode } from "react";
import { LockIcon } from "../../components/lock-icon.tsx";
import { Tick } from "../steps/step-player.tsx";
import { countWords, lockedWords } from "./topic-words.ts";

export interface TopicSizeProps {
  topic: TopicSummary;
  gate: PhraseGate;
  /** Whether the Learner has opened every phrase of the Topic. */
  isFinished: boolean;
}

/** How many phrases a Topic has, and what they sound like or need. */
export function TopicSize({ topic, gate, isFinished }: TopicSizeProps): ReactNode {
  if (gate === "locked") {
    return (
      <span className="flex items-center gap-2">
        <LockIcon className="size-4 shrink-0" />
        {lockedWords(topic)}
      </span>
    );
  }
  return (
    <>
      <span>{countWords(topic)}</span>
      {gate === "open" && topic.hasPreviewAudio && <span>Preview Audio</span>}
      {isFinished && (
        <span className="flex items-center gap-1 text-foreground">
          <Tick className="size-4 shrink-0" />
          Finished
        </span>
      )}
    </>
  );
}
