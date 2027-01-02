import { Link, useRouteContext, type LinkProps } from "@tanstack/react-router";
import { Chevron } from "../../components/chevron.tsx";
import { useHere } from "../../lib/came-from.tsx";
import { openerIn, useOpener } from "../../lib/focus-return.ts";
import { useLearnerLines } from "../lines/use-learner-lines.tsx";
import { useId } from "react";
import type { InAll } from "../days/diary-page.ts";
import { PlacePart } from "../three-places/place-parts.tsx";
import { where } from "../three-places/where.ts";
import { daysName } from "./days-words.ts";

export interface InAllPartProps {
  rows: readonly InAll[];
}

/** What came together so far. A number that would be 0 is not there. */
export function InAllPart({ rows }: InAllPartProps) {
  if (rows.length === 0) return null;
  return (
    <PlacePart title="In all" className="pt-7.5">
      <ul className="*:border-t *:border-border pt-1.5">
        {rows.map((row) => (
          <InAllRow key={row.of} {...row} />
        ))}
      </ul>
    </PlacePart>
  );
}

/** Where a number leads. */
export const wayBehind = {
  talks: { to: where.held },
  people: { to: where.people },
  lines: { to: where.lines, search: { show: "learned" } },
} as const satisfies Readonly<Record<InAll["of"], LinkProps>>;

/** What makes a line a learned one. Somebody who learned in the Topics before there were talks has others, too. */
export function useWhatCounts(): string {
  const lines = useLearnerLines();
  const isAllByTalk = lines?.learned.every((id) => lines.byTalk.has(id)) ?? true;
  return isAllByTalk
    ? "You said or picked each one without opening Help, on two different days."
    : "You said or picked each one without opening Help, on two different days, or learned it in a Topic.";
}

function InAllRow({ of, count, words }: InAll) {
  const { focusReturn } = useRouteContext({ from: "__root__" });
  const note = useWhatCounts();
  const ids = { count: useId(), words: useId(), note: useId() };
  return (
    <li>
      <Link
        {...wayBehind[of]}
        state={useHere(daysName)}
        {...useOpener(focusReturn, openerIn("days", of))}
        aria-labelledby={`${ids.count} ${ids.words}`}
        aria-describedby={of === "lines" ? ids.note : undefined}
        className="flex min-h-13 items-center gap-2.5 py-2.5 text-ui-lead touch-control transition-opacity duration-120 ease-settle active:opacity-60"
      >
        <span id={ids.count} className="min-w-[1.4em] font-medium tabular-nums">
          {count}
        </span>
        <span className="min-w-0 flex-1">
          <span id={ids.words}>{words}</span>
          {of === "lines" && (
            <span id={ids.note} className="block text-ui-note text-muted-foreground">
              {note}
            </span>
          )}
        </span>
        <Chevron direction="forward" className="size-5 shrink-0 text-muted-foreground" />
      </Link>
    </li>
  );
}
