import type { ContentCatalog, WordSetSummary } from "@streetthai/content";
import { useHydrated, useSearch } from "@tanstack/react-router";
import { readListSearch, readSetSearch } from "./list-search.parse.ts";
import {
  originSearch,
  type ListSearch,
  type PhraseListName,
  type SetBehind,
  type SetOrigin,
  type SimpleBehind,
} from "./list-search.ts";

/**
 * The list that the address names. The first render has none, because the server sends one page for
 * every `list`. It has none either while a simple phrase is behind, because the list is that one's.
 */
export function useListName(): PhraseListName | undefined {
  const list = useSearch({ strict: false, select: (search) => shownSearch(search).list });
  return useHydrated() ? list : undefined;
}

/** The Word Set that the address names as the way back, or nothing when this build does not have it. */
export function useSetBehind(
  sets: readonly WordSetSummary[],
): (SetBehind & Pick<WordSetSummary, "title">) | undefined {
  const id = useSearch({ strict: false, select: (search) => shownSearch(search).set });
  const from = useSetOrigin();
  const hydrated = useHydrated();
  const set = hydrated ? sets.find((one) => one.id === id) : undefined;
  return set && { id: set.id, title: set.title, ...originSearch(from) };
}

/**
 * The simple phrase that the address names as the way back from `id`, or nothing when `id` is not its longer
 * version. The first render has none.
 */
export function useSimpleBehind(
  content: Pick<ContentCatalog, "phrases" | "fullerVersion">,
  id: string | undefined,
): SimpleBehind | undefined {
  const { simple, ...search } = useSearch({ strict: false, select: readListSearch });
  const hydrated = useHydrated();
  if (!hydrated || simple === undefined || id === undefined) return undefined;
  if (content.fullerVersion(simple)?.id !== id) return undefined;
  const phrase = content.phrases.find((one) => one.id === simple);
  return phrase && { id: simple, meaning: phrase.meaning, search };
}

/** Where the Word Set was opened. The first render does not know it either. */
export function useSetOrigin(): SetOrigin | undefined {
  const from = useSearch({ strict: false, select: (search) => readSetSearch(search).from });
  return useHydrated() ? from : undefined;
}

/** The list of the open phrase. */
function shownSearch(search: Record<string, unknown>): ListSearch {
  const own = readListSearch(search);
  return own.simple === undefined ? own : {};
}
