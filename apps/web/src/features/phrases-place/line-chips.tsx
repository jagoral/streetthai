import { Link } from "@tanstack/react-router";
import { cn } from "../../lib/utils.ts";
import { where } from "../three-places/where.ts";
import { lineShows, type LineShow } from "./line-show.parse.ts";
import { showNames } from "./phrases-words.ts";
import { useCameFrom, useHere, useOwnHref } from "../../lib/came-from.tsx";
import { phrasesName } from "./phrases-words.ts";

export interface LineChipsProps {
  /** The chip with the ring. */
  shown?: LineShow;
  /** The sets that have a chip. */
  sets?: readonly LineShow[];
  /** `undefined` until the app has read them, as `learnedCount`. */
  savedCount: number | undefined;
  learnedCount?: number | undefined;
}

/** The three sets of lines that are the Learner's own. Each chip opens its set. The chosen one has a ring. */
export function LineChips({ shown, sets = lineShows, savedCount, learnedCount }: LineChipsProps) {
  const isOnLines = useOwnHref().startsWith(where.lines);
  const cameFrom = useCameFrom();
  const here = useHere(phrasesName);
  const counts = { lately: undefined, saved: savedCount, learned: learnedCount };
  return (
    <ul aria-label="Lines to show" className="flex flex-wrap gap-2 pt-2.5 pb-1">
      {sets.map((show) => (
        <li key={show}>
          <Link
            to={where.lines}
            search={{ show }}
            replace={isOnLines}
            resetScroll={!isOnLines}
            state={isOnLines ? { cameFrom } : here}
            activeProps={{}}
            aria-current={show === shown ? "true" : undefined}
            className={cn(
              "flex min-h-11 items-center gap-2 rounded-full px-4 py-1.5 text-ui-note font-medium touch-control transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100",
              show === shown
                ? "bg-tab-pill inset-ring-2 inset-ring-foreground"
                : "bg-card text-card-foreground inset-ring inset-ring-input",
            )}
          >
            {showNames[show]}
            {counts[show] !== undefined && (
              <span className="font-normal text-muted-foreground tabular-nums">{counts[show]}</span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
