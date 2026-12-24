/** The lists besides Phrases that a phrase can be opened from. */
export const phraseListNames = ["saved"] as const;

/** Where a phrase was opened: Back, swipes and the arrow keys stay inside that list. */
export type PhraseListName = (typeof phraseListNames)[number];

/** The part of the address that keeps the list, also after a reload. */
export interface ListSearch {
  list?: PhraseListName;
}

/** The `search` of a link that stays inside `list`, or leads to a phrase in Phrases without one. */
export function listSearch(list: PhraseListName | undefined): ListSearch {
  return list === undefined ? {} : { list };
}

/** Reads the list from an address, and leaves out one that the app does not have. */
export function readListSearch(search: Record<string, unknown>): ListSearch {
  return listSearch(phraseListNames.find((name) => name === search["list"]));
}
