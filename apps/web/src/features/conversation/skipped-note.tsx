import { conversationTopicTitle } from "@streetthai/content";
import { useEffect, useState } from "react";

export interface SkippedNoteProps {
  /** The phrase that Home shows or opens next. */
  nextId: string | undefined;
}

/**
 * Says once on Home where the conversation is that the Learner has just skipped. It goes with the phrase that
 * was there first, because a desktop Home stays open through many phrases.
 */
export function SkippedNote({ nextId }: SkippedNoteProps) {
  const [firstId, setFirstId] = useState(nextId);
  if (firstId === undefined && nextId !== undefined) setFirstId(nextId);
  const [isSaid, setSaid] = useState(false);
  useEffect(() => setSaid(true), []);
  if (firstId !== nextId) return undefined;
  return (
    <>
      <p
        aria-hidden="true"
        className="shrink-0 pt-2 text-ui-sm text-muted-foreground lg:text-ui-md"
      >
        {skippedText}
      </p>
      <p role="status" className="sr-only">
        {isSaid && skippedText}
      </p>
    </>
  );
}

const skippedText = `You find the introduction under Phrases, in the Topic “${conversationTopicTitle}”.`;
