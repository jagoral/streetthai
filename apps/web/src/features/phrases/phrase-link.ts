import { listSearch, type PhraseListName } from "../saved/list-search.ts";

/** Where a row leads: to the phrase, or to the Paywall when it is locked. `list` keeps the list beside it. */
export function phraseLink(id: string, locked: boolean, list?: PhraseListName) {
  return locked
    ? ({ to: "/plans", search: { phrase: id, ...listSearch(list) } } as const)
    : ({ to: "/phrases/$id", params: { id }, search: listSearch(list) } as const);
}
