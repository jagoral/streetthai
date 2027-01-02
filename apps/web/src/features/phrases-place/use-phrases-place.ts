import type { LibraryLists, PhraseSummary } from "@streetthai/content";
import { placeFinder } from "@streetthai/content/phrase-places";
import { useRouteContext } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useAccess } from "../../billing/access-store.ts";
import { useListAccess, useTopicAccess, type ListAccess } from "../../billing/last-access.ts";
import type { LearnerLines } from "../lines/learner-lines.ts";
import { useLearnerLines } from "../lines/use-learner-lines.tsx";
import type { PlacedLines } from "./place-lines.ts";

/** What every page of Phrases goes by. */
export interface PhrasesPlace {
  /** The lines of the Learner. Nobody's until the browser has taken the page over. */
  readonly lines: LearnerLines;
  /** Whether these are the Learner's own. */
  readonly isSettled: boolean;
  readonly library: PlacedLines;
  readonly phrases: ReadonlyMap<string, PhraseSummary>;
  /** What decides which locks are drawn. */
  readonly listAccess: ListAccess | undefined;
  /** What decides which lines play. */
  readonly access: ListAccess | undefined;
  /** How many free days the Thailand Pass has for this account, or `null` while nobody is signed in. */
  readonly freeDays: number | null;
}

export function usePhrasesPlace(): PhrasesPlace {
  const { access: store, content, lastAccess } = useRouteContext({ from: "__root__" });
  const known = useAccess(store);
  const listAccess = useListAccess(known, lastAccess);
  const access = useTopicAccess(known, lastAccess);
  const own = useLearnerLines();
  const lines = own ?? nobodys;
  const phrases = useMemo(
    () => new Map(content.phrases.map((phrase) => [phrase.id, phrase])),
    [content],
  );
  const withoutWords = useMemo(() => placeFinder({ ...content, wordSets: [] }), [content]);
  const hasWords = [...lines.taught].some((id) => withoutWords(id) === undefined);
  const lists = useLists(hasWords);
  const library = useMemo(
    () => ({
      placeOf:
        lists === undefined ? withoutWords : placeFinder({ ...content, wordSets: lists.wordSets }),
      isFree: (id: string) => phrases.get(id)?.access === "free",
    }),
    [content, lists, phrases, withoutWords],
  );
  return {
    lines,
    isSettled: own !== undefined,
    library,
    phrases,
    listAccess,
    access,
    freeDays: known?.freeDays ?? (listAccess?.passEndedAt ? 0 : null),
  };
}

/** The lists of the whole library, which a page loads only when something in it needs them. */
function useLists(isNeeded: boolean): LibraryLists | undefined {
  const { content } = useRouteContext({ from: "__root__" });
  const [, setCame] = useState<LibraryLists | undefined>(undefined);
  useEffect(() => {
    if (!isNeeded || content.peekLists() !== undefined) return;
    let isCurrent = true;
    content.loadLists().then(
      (lists) => {
        if (isCurrent) setCame(lists);
      },
      () => {},
    );
    return () => {
      isCurrent = false;
    };
  }, [content, isNeeded]);
  return isNeeded ? content.peekLists() : undefined;
}

const nobodys: LearnerLines = { byTalk: new Set(), taught: new Set(), learned: [], lately: [] };
