import type { ContentCatalog, LibraryLists } from "@streetthai/content";
import { useEffect, useState } from "react";
import type { Found } from "./find-words.ts";

type FinderCode = typeof import("./finder.ts");

/** The search and its results. */
export interface Finder extends Omit<FinderCode, "findWords"> {
  /** What stands under the text in the words, the sets, the phrases and the dishes. */
  readonly find: (text: string) => Found | undefined;
}

/** What the search looks through. The words and the dishes load with it. */
export type Searched = Pick<
  ContentCatalog,
  "hasSoundIntro" | "priceCount" | "loadLists" | "peekLists" | "phrases" | "topics"
>;

/**
 * The search in `content`, `undefined` while it loads and without `content`, or `"failed"`. It loads after the
 * page, because Phrases has to open fast. Once loaded it is there at once, so that Back shows the results in
 * the first picture.
 */
export function useFinder(content: Searched | undefined): Finder | "failed" | undefined {
  const [, setCame] = useState<LibraryLists | undefined>(undefined);
  const [failedFor, setFailedFor] = useState<Searched | undefined>(undefined);
  useEffect(() => {
    if (content === undefined || finderIn(content) !== undefined) return;
    let isCurrent = true;
    void Promise.all([import("./finder.ts"), content.loadLists()]).then(
      ([module, lists]) => {
        code = module;
        if (isCurrent) setCame(lists);
      },
      () => {
        if (isCurrent) setFailedFor(content);
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [content]);
  if (content === undefined) return undefined;
  return finderIn(content) ?? (failedFor === content ? "failed" : undefined);
}

function finderIn({
  hasSoundIntro,
  priceCount,
  phrases,
  topics,
  peekLists,
}: Searched): Finder | undefined {
  const lists = peekLists();
  if (code === undefined || lists === undefined) return undefined;
  const { findWords, ...parts } = code;
  const where = {
    hasSoundIntro,
    hasPrices: priceCount > 0,
    phrases,
    topics,
    sets: lists.wordSets,
    dishes: lists.dishes,
  };
  return { ...parts, find: (text) => findWords(where, text) };
}

let code: FinderCode | undefined;
