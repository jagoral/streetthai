/** The lists besides Phrases that a phrase can be opened from. */
export const phraseListNames = ["saved"] as const;

/** Where a phrase was opened: Back, swipes and the arrow keys stay inside that list. */
export type PhraseListName = (typeof phraseListNames)[number];

/** The part of the address that keeps the list, also after a reload. */
export interface ListSearch {
  list?: PhraseListName;
  /** The id of the Word Set whose last row opened the phrase. Back leads there. */
  set?: string;
}

/** The `search` of a link that stays inside `list`, or leads to a phrase in Phrases without one. */
export function listSearch(list: PhraseListName | undefined, set?: string): ListSearch {
  return { ...(list === undefined ? {} : { list }), ...(set === undefined ? {} : { set }) };
}
