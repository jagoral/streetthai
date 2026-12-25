import type { WordSetSummary } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { Chevron } from "../../components/chevron.tsx";
import { LockIcon } from "../../components/lock-icon.tsx";
import { openerIn, useOpener, type FocusReturn } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import { originSearch, type SetOrigin } from "../saved/list-search.ts";
import { hasPicture, TopicPicture } from "../topics/topic-picture.tsx";
import { countSetWords } from "./set-words.ts";
import { WordsIcon } from "./words-icon.tsx";

export interface SetRowProps {
  set: WordSetSummary;
  isPaid: boolean;
  /** Whether the app knows that the Learner has no paid access. */
  isLocked: boolean;
  /** The list the row stands in, for the way back to it. */
  list: string;
  /** Where the Learner came from, unless it is Phrases. */
  from: SetOrigin | undefined;
  focusReturn: FocusReturn;
}

/** A Word Set in a list, which opens it. A locked one opens too. */
export function SetRow({ set, isPaid, isLocked, list, from, focusReturn }: SetRowProps) {
  const opener = useOpener(focusReturn, openerIn(list, set.id));
  return (
    <li data-slot="set-row">
      <Link
        to="/phrases/words/$id"
        params={{ id: set.id }}
        search={originSearch(from)}
        {...opener}
        aria-label={`${set.title}, ${countSetWords(set)}${isLocked ? ", locked" : ""}`}
        className="flex min-h-18 items-center gap-3.5 rounded-3xl py-2 pl-3 transition-colors duration-120 ease-settle wrap-anywhere touch-control active:bg-tab-pill"
      >
        <RowPicture setId={set.id} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className={cn("text-ui-lead font-medium", isPaid && "text-muted-foreground")}>
            {set.title}
          </span>
          <span className="text-ui-sm text-muted-foreground">{countSetWords(set)}</span>
        </span>
        <span className="flex size-11 shrink-0 items-center justify-center text-muted-foreground">
          {isLocked ? (
            <LockIcon className="size-4.5" />
          ) : (
            <Chevron direction="forward" className="size-5.5" />
          )}
        </span>
      </Link>
    </li>
  );
}

interface RowPictureProps {
  setId: string;
}

/** The picture of a set, or the sign of Word Sets while it has none. */
function RowPicture({ setId }: RowPictureProps) {
  const className = "size-14 rounded-2xl @max-[16rem]:hidden";
  if (hasPicture(setId))
    return <TopicPicture topic={setId} drawing="small" className={className} />;
  return (
    <span
      data-slot="set-sign"
      className={cn(
        "flex shrink-0 items-center justify-center bg-muted text-muted-foreground",
        className,
      )}
    >
      <WordsIcon className="size-6" />
    </span>
  );
}
