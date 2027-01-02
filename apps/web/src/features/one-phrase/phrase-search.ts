/** The lists, besides the places, in which a line can stand. In `found` it stands alone, as after a search. */
export const lineLists = ["lately", "saved", "learned", "topic", "found"] as const;

export type LineListName = (typeof lineLists)[number];

/**
 * The list that opened a line, which its address keeps, also after a reload. Without one it is the list of its own place.
 */
export interface PhraseSearch {
  list?: LineListName;
  /** The id of the place whose list opened it, when the line is at home in another one. An address can have any other. */
  place?: string;
}
