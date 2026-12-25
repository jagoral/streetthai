import type { PhraseGate, TopicSummary } from "@streetthai/content";
import type { ReactNode } from "react";
import { LockIcon } from "../../components/lock-icon.tsx";
import { Tick } from "../steps/step-player.tsx";
import { openedWords, type TopicProgress } from "./opened-phrases.ts";
import { countWords, lockedWords } from "./topic-words.ts";

export interface TopicSizeProps {
  topic: TopicSummary;
  gate: PhraseGate;
  progress: TopicProgress;
}

/** How many phrases a Topic has and how many were opened, and what they sound like or need. */
export function TopicSize({ topic, gate, progress }: TopicSizeProps): ReactNode {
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
      <span>{gate === "open" ? openedWords(topic, progress) : countWords(topic)}</span>
      {gate === "open" && topic.hasPreviewAudio && <span>Preview Audio</span>}
      {gate === "open" && progress.isFinished && (
        <span className="flex items-center gap-1 text-foreground">
          <Tick className="size-4 shrink-0" />
          Finished
        </span>
      )}
    </>
  );
}
