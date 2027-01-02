import { foundIn, type ListSearch } from "../saved/list-search.ts";

/** The lists of the Learner in which a line can stand. */
export const ownLists = ["lately", "saved", "learned"] as const;

/**
 * The lists, besides the places, that can open a line. In `found` it stands alone, as after a search, and so it does
 * after "Find a word" among the Word Sets (`words`) or in Phrases (`phrases`), which older addresses name.
 */
export const lineLists = [...ownLists, "topic", "found", ...foundIn] as const;

export type LineListName = (typeof lineLists)[number];

/**
 * The list that opened a line, which its address keeps, also after a reload. Without one it is the list of its own place.
 * The Word Set in `set`, where that one was opened (`from`), and the shorter phrase in `simple` are the way back.
 */
export interface PhraseSearch extends Omit<ListSearch, "list"> {
  list?: LineListName;
  /** The id of the place whose list opened it, when the line is at home in another one. An address can have any other. */
  place?: string;
}
