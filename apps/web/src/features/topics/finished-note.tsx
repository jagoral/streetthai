import type { TopicSummary } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { openerIn, type FocusReturn, useOpener } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";

export interface FinishedNoteProps {
  topics: readonly TopicSummary[];
  /** `undefined` while it is not known. Then the note says nothing about the Thailand Pass. */
  hasPaidAccess: boolean | undefined;
  /** Leads to the list of the Topics, and takes the focus back. Without it the list is in sight already. */
  wayToTopics?: WayToTopicsProps;
  /** Home names itself by this heading. In a Topic it is a line of the page. */
  title: "h2" | "p";
  id?: string;
  className?: string;
  titleClassName: string;
  textClassName: string;
}

/**
 * What Home and a Topic say once the Learner has opened every phrase they may open: that these are finished,
 * that they can be repeated, and what the locked Topics need. It never leads to a price.
 */
export function FinishedNote({
  topics,
  hasPaidAccess,
  wayToTopics,
  title: Title,
  id,
  className,
  titleClassName,
  textClassName,
}: FinishedNoteProps) {
  const hasPaidTopics = topics.some(({ access }) => access === "pass");
  const isFreePart = hasPaidTopics && hasPaidAccess !== true;
  return (
    <div data-slot="finished-note" className={cn("shrink-0", className)}>
      <Title id={id} className={cn("text-balance", titleClassName)}>
        {isFreePart
          ? "You have finished all the free phrases"
          : "You have finished all the phrases"}
      </Title>
      <p className={cn("text-pretty text-muted-foreground", textClassName)}>
        You can repeat them, and they stay finished.
        {isFreePart && hasPaidAccess === false && (
          <>
            {" For "}
            {wayToTopics === undefined ? lockedTopics : <WayToTopics {...wayToTopics} />}, you need
            the paid Thailand Pass.
          </>
        )}
      </p>
    </div>
  );
}

export interface WayToTopicsProps {
  /** The list that the link is in, for the way back to it. */
  from: string;
  focusReturn: FocusReturn;
}

function WayToTopics({ from, focusReturn }: WayToTopicsProps) {
  const opener = useOpener(focusReturn, openerIn(from, "topics"));
  return (
    <Link
      to="/phrases"
      {...opener}
      className="relative inline-block text-foreground underline decoration-1 underline-offset-4 after:absolute after:inset-x-0 after:-inset-y-3 touch-control"
    >
      {lockedTopics}
    </Link>
  );
}

const lockedTopics = "the Topics with a lock";
