import type { TopicSummary } from "@streetthai/content";
import { cn } from "../../lib/utils.ts";

export interface TopicFinishedNoteProps {
  topic: Pick<TopicSummary, "title" | "canSay">;
  id?: string;
  className?: string;
  titleClassName: string;
  textClassName: string;
}

/** What Home says between two Topics: that the last one is finished, and what the Learner can say now. */
export function TopicFinishedNote({
  topic: { title, canSay },
  id,
  className,
  titleClassName,
  textClassName,
}: TopicFinishedNoteProps) {
  return (
    <div data-slot="topic-finished-note" className={cn("shrink-0", className)}>
      <h2 id={id} className={cn("text-balance wrap-anywhere", titleClassName)}>
        You have finished “{title}”
      </h2>
      {canSay !== undefined && (
        <p className={cn("text-pretty text-muted-foreground", textClassName)}>{canSay}</p>
      )}
    </div>
  );
}
