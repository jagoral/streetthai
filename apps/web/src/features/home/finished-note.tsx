import type { TopicSummary } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { openerIn, type FocusReturn, useOpener } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";

export interface FinishedNoteProps {
  topics: readonly TopicSummary[];
  hasPaidAccess: boolean;
  focusReturn: FocusReturn;
  /** The list its link is in, for the way back to it. */
  from: string;
  /** The id of its heading, when a section is named by it. */
  id?: string;
  className?: string;
  titleClassName: string;
  textClassName: string;
}

/**
 * What Home and a Topic say once the Learner has opened every phrase they may open: that these are finished,
 * that they can be repeated, and what the other Topics need. It leads to the list of the Topics and never to a price.
 */
export function FinishedNote({
  topics,
  hasPaidAccess,
  focusReturn,
  from,
  id,
  className,
  titleClassName,
  textClassName,
}: FinishedNoteProps) {
  const opener = useOpener(focusReturn, openerIn(from, "topics"));
  const hasLocked = !hasPaidAccess && topics.some(({ access }) => access === "pass");
  return (
    <div data-slot="finished-note" className={cn("shrink-0", className)}>
      <h2 id={id} className={cn("text-balance", titleClassName)}>
        {hasLocked ? "You have finished all the free phrases" : "You have finished all the phrases"}
      </h2>
      <p className={cn("text-pretty text-muted-foreground", textClassName)}>
        You can repeat them, and they stay finished.
        {hasLocked && (
          <>
            {" For "}
            <Link
              to="/phrases"
              {...opener}
              className="relative whitespace-nowrap text-foreground underline decoration-1 underline-offset-4 after:absolute after:inset-x-0 after:-inset-y-3 touch-control"
            >
              the other Topics
            </Link>
            , you need the paid Thailand Pass.
          </>
        )}
      </p>
    </div>
  );
}
