/** The lists that have the field "Find a word": the Word Sets, and Phrases. */
export const foundIn = ["words", "phrases"] as const;

export type FoundIn = (typeof foundIn)[number];

/** The lists besides a Topic that a phrase can be opened from: Saved, and what "Find a word" found. */
export const phraseListNames = ["saved", ...foundIn] as const;

/**
 * Where a phrase was opened, and where Back leads. Swipes and the arrow keys stay inside Saved. A phrase that
 * was found stands alone.
 */
export type PhraseListName = (typeof phraseListNames)[number];

/** Where a Word Set was opened, when Back does not lead to the list of them: in its Topic, or on a phrase. */
export const setOrigins = ["topic", "phrase"] as const;

export type SetOrigin = (typeof setOrigins)[number];

/** Where "Find a word" found the open phrase, or nothing when another list has it. */
export function foundInList(list: PhraseListName | undefined): FoundIn | undefined {
  return foundIn.find((name) => name === list);
}

/** Where Back leads from something that "Find a word" found, and its name. The text is still there. */
export function wayToFound(list: FoundIn) {
  return list === "words"
    ? ({ name: "Words", link: { to: "/phrases/words", resetScroll: false } } as const)
    : ({ name: "Phrases", link: { to: "/phrases", resetScroll: false } } as const);
}

/** The part of the address of a Word Set that keeps where the Learner came from. */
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
  /**
   * The id of the simple phrase whose row "You can also say" opened this one. Back leads there, and the
   * other values are then those of the simple phrase, for the way back.
   */
  simple?: string;
}

/** The simple phrase that Back leads to, and the list that stands beside it there. */
export interface SimpleBehind {
  readonly id: string;
  readonly meaning: string;
  readonly search: ListSearch;
}

/** The `search` of a link that stays inside `list`, or leads to a phrase in Phrases without one. */
export function listSearch(list: PhraseListName | undefined, set?: SetBehind): ListSearch {
  return {
    ...(list === undefined ? {} : { list }),
    ...(set === undefined ? {} : { set: set.id, ...originSearch(set.from) }),
  };
}

/** The `search` of the Fuller Version of `simple`, or an empty one when no simple phrase led there. */
export function simpleSearch(simple: Pick<SimpleBehind, "id" | "search"> | undefined): ListSearch {
  return simple === undefined ? {} : { ...simple.search, simple: simple.id };
}

export function originSearch(from: SetOrigin | undefined): SetSearch {
  return from === undefined ? {} : { from };
}
