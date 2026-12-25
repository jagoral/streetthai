import type { PhraseGate, PhraseSummary } from "@streetthai/content";
import { Link, useLocation } from "@tanstack/react-router";
import { useLayoutEffect, useRef } from "react";
import { Chevron } from "../../components/chevron.tsx";
import { LockIcon } from "../../components/lock-icon.tsx";
import { cn } from "../../lib/utils.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { simpleSearch, type ListSearch } from "../saved/list-search.ts";

export interface AlsoSayProps {
  fuller: FullerVersion;
  /** The id of the simple phrase. */
  simple: string;
  memory: StageMemory;
}

/** The longer or more polite version of a simple phrase, and the list that Back shows again. */
export interface FullerVersion extends Pick<PhraseSummary, "id" | "meaning"> {
  readonly gate: PhraseGate;
  readonly search: ListSearch;
}

/** The slot of the row, by which the stage finds it. */
export const alsoSaySlot = "also-say";

/**
 * The row under the title of a simple phrase. A click opens its fuller version and plays it, or the offer
 * when it is locked. Each way back puts the focus on the row. A row or an arrow key of the list does not.
 */
export function AlsoSay({ fuller, simple, memory }: AlsoSayProps) {
  const { id, meaning, gate, search } = fuller;
  const step = useLocation({ select: ({ state }) => state.key });
  const row = useRef<HTMLAnchorElement>(null);
  const isLocked = gate === "locked";
  const words = meaning.split(" ");
  const last = words.pop();

  useLayoutEffect(() => {
    const place = memory.returnsTo;
    if (place?.id !== simple || (place.step ?? step) !== step) return;
    memory.returnsTo = undefined;
    row.current?.focus();
  }, [memory, simple, step]);

  return (
    <Link
      ref={row}
      {...fullerLink(id, isLocked, simpleSearch({ id: simple, search }))}
      data-slot={alsoSaySlot}
      data-stage-keys=""
      aria-label={`You can also say: ${meaning}${isLocked ? " Needs the Thailand Pass." : ""}`}
      onClick={(event) => {
        if (!isPlainClick(event)) return;
        memory.returnsTo = { id: simple, step };
        if (gate === "open") memory.playNext(id);
      }}
      className="-mx-3.5 flex min-h-10 w-fit max-w-[calc(100%+1.75rem)] items-baseline gap-3.5 rounded-[1.25rem] px-3.5 py-2.25 hover:bg-muted dark:hover:bg-card"
    >
      <span className="shrink-0 text-ui-sm leading-[1.375rem] text-muted-foreground grand:text-ui-md grand:leading-[1.625rem]">
        You can also say
      </span>
      <span className="min-w-0 text-ui-lead leading-[1.375rem] font-medium grand:text-ui-lead-lg grand:leading-[1.625rem]">
        {words.join(" ")}{" "}
        <span className="whitespace-nowrap">
          {last}
          {isLocked ? (
            <LockIcon className={cn(signClassName, "ml-3")} />
          ) : (
            <Chevron
              direction="forward"
              className={cn(signClassName, "ml-2.5", gate === "unknown" && "invisible")}
            />
          )}
        </span>
      </span>
    </Link>
  );
}

function fullerLink(id: string, isLocked: boolean, search: ListSearch) {
  return isLocked
    ? ({ to: "/plans", search: { phrase: id, ...search } } as const)
    : ({ to: "/phrases/$id", params: { id }, search } as const);
}

const signClassName = "inline-block size-4.5 align-[-0.2em] text-muted-foreground";
