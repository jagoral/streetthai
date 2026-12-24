import type { PhraseGate, TopicSummary } from "@streetthai/content";
import type { ReactNode } from "react";
import { LockIcon } from "../../components/lock-icon.tsx";
import { countWords, lockedWords } from "./topic-words.ts";

export interface TopicSizeProps {
  topic: TopicSummary;
  gate: PhraseGate;
}

/** How many phrases a Topic has, and what they sound like or need. */
export function TopicSize({ topic, gate }: TopicSizeProps): ReactNode {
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
    </>
  );
}
