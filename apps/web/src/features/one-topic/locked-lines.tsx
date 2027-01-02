import type { PhraseSummary } from "@streetthai/content";
import { ordersOfDishes } from "@streetthai/content/phrase-pages";
import { Link, useRouteContext, type LinkProps } from "@tanstack/react-router";
import { Chevron } from "../../components/chevron.tsx";
import { useHere } from "../../lib/came-from.tsx";
import { openerIn, useOpener } from "../../lib/focus-return.ts";
import { where } from "../three-places/where.ts";

export interface LockedLinesProps {
  phrases: readonly PhraseSummary[];
  /** What the page is called, for the way back. */
  from: string;
  /** `false` while the app does not know whether the Learner has the Thailand Pass: then no line leads to it. */
  isLocked: boolean;
}

/**
 * The lines of a Topic that the Learner cannot open yet, to read in English. Their group has the lock, so no line has
 * one. The order of a dish is free on the page of that dish, and leads there.
 */
export function LockedLines({ phrases, from, isLocked }: LockedLinesProps) {
  return (
    <ul>
      {phrases.map(({ id, meaning }) => {
        const dish = ordersOfDishes[id];
        if (dish !== undefined)
          return (
            <Line
              key={id}
              id={id}
              meaning={meaning}
              from={from}
              way={{ to: where.dish, params: { slug: dish } }}
              note={freeInDishes}
            />
          );
        if (!isLocked)
          return (
            <li key={id} data-slot="text-line" data-line={id} className={rowClassName}>
              {meaning}
            </li>
          );
        return (
          <Line
            key={id}
            id={id}
            meaning={meaning}
            from={from}
            way={{ to: "/plans", search: { phrase: id } }}
          />
        );
      })}
    </ul>
  );
}

interface LineProps extends Pick<PhraseSummary, "id" | "meaning"> {
  from: string;
  way: LinkProps;
  /** Where the line is free. Without it the line is locked. */
  note?: string;
}

function Line({ id, meaning, from, way, note }: LineProps) {
  const { focusReturn } = useRouteContext({ from: "__root__" });
  return (
    <li data-slot={note === undefined ? "locked-line" : "free-line"} data-line={id}>
      <Link
        {...way}
        state={useHere(from)}
        {...useOpener(focusReturn, openerIn("lines", id))}
        aria-label={`${meaning} ${note ?? "Locked."}`}
        className={`${rowClassName} touch-control transition-opacity duration-120 ease-settle active:opacity-60`}
      >
        <span className="flex min-w-0 flex-1 flex-col">
          <span>{meaning}</span>
          {note !== undefined && <span className="text-ui-sm text-muted-foreground">{note}</span>}
        </span>
        {note !== undefined && (
          <Chevron direction="forward" className="size-5 shrink-0 text-muted-foreground" />
        )}
      </Link>
    </li>
  );
}

const freeInDishes = "Order it free in Dishes";
const rowClassName = "flex min-h-11 items-center gap-3 py-2 text-ui-lead text-pretty wrap-anywhere";
