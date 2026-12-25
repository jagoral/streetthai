import type { WordSetSummary } from "@streetthai/content";
import { useHydrated, useSearch } from "@tanstack/react-router";
import { readListSearch } from "./list-search.parse.ts";
import { type PhraseListName } from "./list-search.ts";

/**
 * The list that the address names. The first render has none, because the server sends one page for
 * every `list`.
 */
export function useListName(): PhraseListName | undefined {
  const list = useSearch({ strict: false, select: (search) => readListSearch(search).list });
  return useHydrated() ? list : undefined;
}

/** The Word Set that the address names as the way back, or nothing when this build does not have it. */
export function useSetBehind(sets: readonly WordSetSummary[]): WordSetSummary | undefined {
  const id = useSearch({ strict: false, select: (search) => readListSearch(search).set });
  const hydrated = useHydrated();
  return hydrated ? sets.find((set) => set.id === id) : undefined;
}
