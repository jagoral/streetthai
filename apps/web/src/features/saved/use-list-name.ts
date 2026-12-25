import type { WordSetSummary } from "@streetthai/content";
import { useHydrated, useSearch } from "@tanstack/react-router";
import { readListSearch, readSetSearch } from "./list-search.parse.ts";
import {
  originSearch,
  type PhraseListName,
  type SetBehind,
  type SetOrigin,
} from "./list-search.ts";

/**
 * The list that the address names. The first render has none, because the server sends one page for
 * every `list`.
 */
export function useListName(): PhraseListName | undefined {
  const list = useSearch({ strict: false, select: (search) => readListSearch(search).list });
  return useHydrated() ? list : undefined;
}

/** The Word Set that the address names as the way back, or nothing when this build does not have it. */
export function useSetBehind(
  sets: readonly WordSetSummary[],
): (SetBehind & Pick<WordSetSummary, "title">) | undefined {
  const id = useSearch({ strict: false, select: (search) => readListSearch(search).set });
  const from = useSetOrigin();
  const hydrated = useHydrated();
  const set = hydrated ? sets.find((one) => one.id === id) : undefined;
  return set && { id: set.id, title: set.title, ...originSearch(from) };
}

/** Where the Word Set, or the list of them, was opened. The first render does not know it either. */
export function useSetOrigin(): SetOrigin | undefined {
  const from = useSearch({ strict: false, select: (search) => readSetSearch(search).from });
  return useHydrated() ? from : undefined;
}
