/** The lists besides Phrases that a phrase can be opened from. */
export const phraseListNames = ["saved"] as const;

/** Where a phrase was opened: Back, swipes and the arrow keys stay inside that list. */
export type PhraseListName = (typeof phraseListNames)[number];

/** Where a Word Set was opened, when Back does not lead to Phrases: from Home, or in its Topic. */
export const setOrigins = ["home", "topic"] as const;

export type SetOrigin = (typeof setOrigins)[number];

/** The part of the address of a Word Set, and of their list, that keeps where the Learner came from. */
export interface SetSearch {
  from?: SetOrigin;
}

/** The Word Set that Back leads to, and where Back leads from there. */
export interface SetBehind extends SetSearch {
  readonly id: string;
}

/** The part of the address that keeps the list, also after a reload. */
export interface ListSearch extends SetSearch {
  list?: PhraseListName;
  /** The id of the Word Set whose last row opened the phrase. Back leads there. */
  set?: string;
}

/** The `search` of a link that stays inside `list`, or leads to a phrase in Phrases without one. */
export function listSearch(list: PhraseListName | undefined, set?: SetBehind): ListSearch {
  return {
    ...(list === undefined ? {} : { list }),
    ...(set === undefined ? {} : { set: set.id, ...originSearch(set.from) }),
  };
}

export function originSearch(from: SetOrigin | undefined): SetSearch {
  return from === undefined ? {} : { from };
}
