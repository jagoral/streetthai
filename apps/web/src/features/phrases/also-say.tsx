import type { PhraseGate, PhraseSummary } from "@streetthai/content";
import { Link, useRouter, type AnyRouter } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { Chevron } from "../../components/chevron.tsx";
import { LockIcon } from "../../components/lock-icon.tsx";
import { cn } from "../../lib/utils.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { simpleSearch, type ListSearch, type SimpleBehind } from "../saved/list-search.ts";

export interface AlsoSayProps {
  fuller: FullerLink;
  /** The id of the simple phrase. */
  simple: string;
  memory: StageMemory;
  /** Whether it is lower, so that it keeps clear of the title in a low window. */
  isLow: boolean;
}

/** The Fuller Version of a simple phrase, and the list that Back shows again. */
export interface FullerLink extends Pick<PhraseSummary, "id" | "meaning"> {
  readonly gate: PhraseGate;
  readonly search: ListSearch;
}

/** The slot of the row, by which the stage finds it. */
export const alsoSaySlot = "also-say";

/**
 * The row under the title of a simple phrase. A click opens its Fuller Version and plays it, or the offer
 * when it is locked. Each way back puts the focus on the row. A row or an arrow key of the list does not.
 */
export function AlsoSay({ fuller, simple, memory, isLow }: AlsoSayProps) {
  const { id, meaning, gate } = fuller;
  const row = useRowFocus(simple, memory);
  return (
    <Link
      ref={row}
      {...fullerLink(fuller, simple)}
      resetScroll={false}
      data-slot={alsoSaySlot}
      data-stage-keys=""
      onClick={(event) => {
        if (isPlainClick(event) && gate === "open") memory.playNext(id);
      }}
      className={alsoSayClassName(isLow)}
    >
      <AlsoSayParts label="You can also say" sentence={meaning} gate={gate} />
    </Link>
  );
}

/** The classes of the link around `AlsoSayParts`. */
export function alsoSayClassName(isLow: boolean): string {
  return cn(
    "-mx-3.5 flex w-fit max-w-[calc(100%+1.75rem)] items-baseline gap-3.5 rounded-[1.25rem] px-3.5 hover:bg-muted dark:hover:bg-card",
    isLow ? "py-0.75 focus-visible:outline-offset-0" : "min-h-10 py-2.25",
  );
}

export interface AlsoSayPartsProps {
  label: string;
  sentence: string;
  gate: PhraseGate;
  /** What it opens: another page, or a box further down on this one, which is less and has a quieter name. */
  opens?: "page" | "box";
}

/** What stands in a row under the title on a desktop: a label, a sentence and an arrow or a lock. */
export function AlsoSayParts({ label, sentence, gate, opens = "page" }: AlsoSayPartsProps) {
  const words = sentence.split(" ");
  const last = words.pop();
  return (
    <>
      <span className="shrink-0 text-ui-sm leading-[1.375rem] text-muted-foreground grand:text-ui-md grand:leading-[1.625rem]">
        {label}
      </span>
      <span
        className={cn(
          "min-w-0 text-ui-lead leading-[1.375rem] grand:text-ui-lead-lg grand:leading-[1.625rem]",
          opens === "page" ? "font-medium" : "font-normal text-muted-foreground",
        )}
      >
        {words.join(" ")}{" "}
        <span className="whitespace-nowrap">
          {last}
          {gate === "locked" ? (
            <LockIcon className={cn(signClassName, "ml-3")} />
          ) : (
            <Chevron
              direction={opens === "page" ? "forward" : "down"}
              className={cn(
                signClassName,
                "ml-2.5 in-data-popup-open:rotate-180",
                gate === "unknown" && "invisible",
              )}
            />
          )}
        </span>
      </span>
    </>
  );
}

/** Where the row of the phrase `simple` leads, and what a screen reader says for it. */
export function fullerLink({ id, meaning, gate, search: list }: FullerLink, simple: string) {
  const isLocked = gate === "locked";
  const search = simpleSearch({ id: simple, search: list });
  const name = `You can also say: ${meaning}${isLocked ? " Needs the Thailand Pass." : ""}`;
  return isLocked
    ? ({ to: "/plans", search: { phrase: id, ...search }, "aria-label": name } as const)
    : ({ to: "/phrases/$id", params: { id }, search, "aria-label": name } as const);
}

/** Gives the row of the open phrase `simple` the focus on each way back to it. */
export function useRowFocus(
  simple: string,
  memory: StageMemory | undefined,
): RefObject<HTMLAnchorElement | null> {
  const router = useRouter();
  const row = useRef<HTMLAnchorElement>(null);
  useLayoutEffect(() => {
    if (memory === undefined) return;
    const place = memory.returnsTo;
    memory.returnsTo = undefined;
    const step = stepOf(router);
    if (place?.id === simple && (place.step ?? step) === step) row.current?.focus();
  }, [memory, router, simple]);
  return row;
}

/**
 * For the page of a Fuller Version, or its offer: the browser's Back to the step before it, where the simple
 * phrase is, puts the focus on the row. Another way to the simple phrase does not.
 */
export function useReturnToRow(
  simple: Pick<SimpleBehind, "id"> | undefined,
  memory: StageMemory,
): void {
  const router = useRouter();
  const id = simple?.id;
  useEffect(() => {
    if (id !== undefined) memory.returnsTo = { id, step: stepOf(router) - 1 };
  }, [id, memory, router]);
}

// PLATFORM: @tanstack/react-router@1.170.46 keeps the place in the history in this field of its state.
function stepOf({ state }: AnyRouter): number {
  const { __TSR_index: step } = state.location.state;
  return step;
}

const signClassName =
  "inline-block size-4.5 align-[-0.2em] text-muted-foreground forced-colors:text-inherit";
