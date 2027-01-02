/** The sets of the Learner's own lines, in the order of their chips. */
export const lineShows = ["lately", "saved", "learned"] as const;

export type LineShow = (typeof lineShows)[number];

export interface LinesSearch {
  /** Which set the page shows. Without it the newest lines. */
  show?: LineShow | undefined;
}

/** Reads from an address which lines the page shows. A name that is no set counts as none. */
export function readLinesSearch(search: Record<string, unknown>): LinesSearch {
  return { show: lineShows.find((one) => one === search["show"]) };
}
