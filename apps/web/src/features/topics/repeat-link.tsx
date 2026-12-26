import { Link } from "@tanstack/react-router";
import { textPressClassName } from "../../components/action-class.ts";
import { openerIn, useOpener, type FocusReturn } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import type { TopicAct } from "./topic-act.ts";

export interface RepeatLinkProps {
  repeat: NonNullable<TopicAct["repeat"]>;
  /** The list of the Topic, which the way back leads to. */
  list: string;
  focusReturn: FocusReturn;
}

/**
 * Goes through a finished Topic again from its first phrase, while the button of the page leads on to another
 * Topic. It begins nothing, so Home goes on where it did.
 */
export function RepeatLink({ repeat, list, focusReturn }: RepeatLinkProps) {
  const { id } = repeat.phrase;
  const opener = useOpener(focusReturn, openerIn(list, "repeat"), openerIn(list, id));
  return (
    <Link
      to="/phrases/$id"
      params={{ id }}
      {...opener}
      aria-label={repeat.name}
      className={quietLinkClassName}
    >
      {repeat.text}
    </Link>
  );
}

/** A way on from a finished Topic beside its one filled button. */
export const quietLinkClassName = cn(
  textPressClassName,
  "touch-control inline-flex min-h-11 items-center text-ui-md font-medium underline underline-offset-4",
);
