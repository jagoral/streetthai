import { conversationTopicTitle } from "@streetthai/content";
import { useEffect, useState } from "react";

/** Says once on Home where the conversation is that the Learner has just skipped. */
export function SkippedNote() {
  const [isSaid, setSaid] = useState(false);
  useEffect(() => setSaid(true), []);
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

const skippedText = `You find the first conversation in the Topic “${conversationTopicTitle}”.`;
