import { Link } from "@tanstack/react-router";
import { Chevron } from "../../components/chevron.tsx";
import { openerIn, useOpener, type FocusReturn } from "../../lib/focus-return.ts";
import { wordsTitle } from "./set-words.ts";
import { WordsIcon } from "./words-icon.tsx";

export interface WordsLinkProps {
  /** How many Word Sets there are, locked ones too. */
  count: number;
  focusReturn: FocusReturn;
}

/** The row of Phrases on a phone that opens the list of Word Sets. */
export function WordsLink({ count, focusReturn }: WordsLinkProps) {
  const opener = useOpener(focusReturn, openerIn("topics", "words"));
  const sets = `${count} ${count === 1 ? "set" : "sets"}`;
  return (
    <Link
      to="/phrases/words"
      {...opener}
      aria-label={`${wordsTitle}, ${sets}`}
      className="@container flex min-h-13 items-center gap-3 rounded-3xl pl-2 transition-colors duration-120 ease-settle touch-control active:bg-muted"
    >
      <WordsIcon className="-mr-px ml-px size-5.5 shrink-0 @max-[10rem]:hidden" />
      <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3">
        <span className="text-ui-lead font-medium">{wordsTitle}</span>
        <span className="text-ui-md text-muted-foreground tabular-nums">{sets}</span>
      </span>
      <span className="-ml-2 flex size-11 shrink-0 items-center justify-center text-muted-foreground">
        <Chevron direction="forward" className="size-5.5" />
      </span>
    </Link>
  );
}
