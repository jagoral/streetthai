import { useState } from "react";
import { cn } from "../../lib/utils.ts";

export interface BookmarkProps {
  saved: boolean;
  /**
   * Whether a change moves: a ball drops in and the ink rises, or the ink drains. Ink that is still
   * draining turns around at once, without a ball.
   */
  moves?: boolean;
  className: string;
}

/** The decorative bookmark of the Memory Bank, filled with ink once the phrase is saved. */
export function Bookmark({ saved, moves = false, className }: BookmarkProps) {
  const [isEmpty, setIsEmpty] = useState(!saved);
  return (
    <span
      aria-hidden="true"
      data-slot="bookmark"
      data-saved={saved}
      data-moves={moves}
      data-empty={isEmpty}
      className={cn("relative block shrink-0", className)}
    >
      <svg viewBox="0 0 24 24" className="size-full" {...outline}>
        <path d={bookmarkPath} />
      </svg>
      <svg
        viewBox="0 0 24 24"
        data-slot="bookmark-ink"
        onTransitionStart={() => setIsEmpty(false)}
        onTransitionEnd={() => setIsEmpty(!saved)}
        className="bookmark-ink absolute inset-0 size-full"
        {...outline}
        fill="currentColor"
      >
        <path d={bookmarkPath} />
      </svg>
      {saved && moves && isEmpty && (
        <span
          data-slot="bookmark-ball"
          className="absolute top-0 left-1/2 size-1/4 -translate-x-1/2 rounded-full bg-current opacity-0 motion-safe:animate-bookmark-ball"
        />
      )}
    </span>
  );
}

const outline = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const bookmarkPath =
  "M7.25 4h9.5A1.75 1.75 0 0 1 18.5 5.75V20L12 15.25 5.5 20V5.75A1.75 1.75 0 0 1 7.25 4Z";
