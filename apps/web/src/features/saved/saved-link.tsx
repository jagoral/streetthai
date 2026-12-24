import { Link } from "@tanstack/react-router";
import type { Ref } from "react";
import { Chevron } from "../../components/chevron.tsx";
import { fadeChange } from "../../lib/screen-change.ts";
import { Bookmark } from "./bookmark.tsx";
import { savedTitle } from "./saved-words.ts";

export interface SavedLinkProps {
  /** How many phrases are saved, locked ones too. */
  count: number;
  ref?: Ref<HTMLAnchorElement>;
}

/** The first row of Phrases on a phone, which opens Saved. */
export function SavedLink({ count, ref }: SavedLinkProps) {
  return (
    <Link
      to="/saved"
      ref={ref}
      viewTransition={fadeChange}
      aria-label={savedLabel(count)}
      className="flex min-h-13 items-center gap-3 rounded-3xl pl-2 transition-colors duration-120 ease-settle touch-control active:bg-muted"
    >
      <Bookmark saved className="size-5.5" />
      <span className="min-w-0 flex-1 text-ui-lead font-medium">{savedTitle}</span>
      <span className="flex shrink-0 items-center text-ui-md text-muted-foreground tabular-nums">
        {count}
        <span className="ml-1 flex size-11 items-center justify-center">
          <Chevron direction="forward" className="size-5.5" />
        </span>
      </span>
    </Link>
  );
}

/** What a screen reader says for the row that opens Saved. */
export function savedLabel(count: number): string {
  return `Saved, ${count} ${count === 1 ? "phrase" : "phrases"}`;
}
