import { useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import type { WordSetSummary } from "@streetthai/content";
import type { StageMemory } from "../../stage/stage-memory.ts";
import type { FoundIn } from "../saved/list-search.ts";
import type { Found } from "./find-words.ts";
import type { FoundWordsSource } from "./found-words.tsx";
import type { Finder } from "./use-finder.ts";
import { WordField } from "./word-field.tsx";
import { manySets } from "./word-sections.ts";

export interface FindInPaneOptions {
  /** The list that the field stands over, which the way back from a result leads to. */
  list: FoundIn;
  /** What the Learner looks for when the list opens. */
  first: string;
  sets: readonly WordSetSummary[];
  /** Without it there is no field. */
  source: FoundWordsSource | undefined;
  /** The search. While it loads, the Learner can type already. When it failed to load, there is no field. */
  finder: Pick<Finder, "findWords" | "isNothing" | "FoundStatus"> | "failed" | undefined;
  memory: StageMemory;
  scroller: RefObject<HTMLDivElement | null>;
}

export interface FindInPane {
  readonly text: string;
  readonly found: Found | undefined;
  /** Whether results stand in the place of the list. */
  readonly isFinding: boolean;
  /** The field with what it says about the results, or nothing when the list has none. */
  readonly field: React.ReactNode;
  /** Hears a key on the list: Up and Down move the focus through the results, and Escape leads to the field. */
  readonly onListKey: (event: KeyboardEvent) => void;
}

/**
 * The field over a list on a desktop, whose results stand in the place of its rows. Up and Down then only move
 * the focus. The list is at its old place again when the Learner looks for nothing.
 */
export function useFindInPane({
  list,
  first,
  sets,
  source,
  finder,
  memory,
  scroller,
}: FindInPaneOptions): FindInPane {
  const box = useRef<HTMLDivElement>(null);
  const placeBefore = useRef<number>(undefined);
  const [text, setText] = useState(first);
  const hasField = source !== undefined && sets.length >= manySets && finder !== "failed";
  const search = hasField ? finder : undefined;
  const found = hasField ? search?.findWords({ sets, ...source.content }, text) : undefined;
  const isFinding = found !== undefined && search?.isNothing(found) === false;
  const change = (next: string) => {
    if (!isFinding) placeBefore.current = scroller.current?.scrollTop;
    memory.findText[list] = next;
    setText(next);
  };
  const isListed = useRef(!isFinding);
  useLayoutEffect(() => {
    const { current: pane } = scroller;
    if (pane === null || isListed.current === !isFinding) return;
    isListed.current = !isFinding;
    if (isFinding) pane.scrollTop = 0;
    else if (placeBefore.current !== undefined) pane.scrollTop = placeBefore.current;
    else pane.querySelector("[data-open]")?.scrollIntoView({ block: "center" });
  }, [isFinding, scroller]);
  const moveFocus = (event: KeyboardEvent, by: 1 | -1) => {
    const stops = [
      ...(box.current?.querySelectorAll<HTMLElement>("input") ?? []),
      ...(scroller.current?.querySelectorAll<HTMLElement>(
        isFinding ? "a, button" : "[data-open]",
      ) ?? []),
    ];
    const at = stops.findIndex((stop) => stop === document.activeElement);
    event.preventDefault();
    if (at !== -1) stops[at + by]?.focus();
  };
  return {
    text,
    found,
    isFinding,
    field: hasField && (
      <>
        <WordField
          ref={box}
          text={text}
          onChange={change}
          onEnter={() => {
            if (isFinding) scroller.current?.querySelector<HTMLElement>("a, button")?.focus();
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") moveFocus(event, 1);
            else if (event.key === "Escape") event.currentTarget.blur();
          }}
        />
        <div className="px-3.5">{search && <search.FoundStatus found={found} text={text} />}</div>
      </>
    ),
    onListKey: (event) => {
      if (!isFinding) return;
      if (event.key === "ArrowDown") moveFocus(event, 1);
      else if (event.key === "ArrowUp") moveFocus(event, -1);
      else if (event.key === "Escape") {
        event.preventDefault();
        box.current?.querySelector("input")?.focus();
      }
    },
  };
}
