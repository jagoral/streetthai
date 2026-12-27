/**
 * Which word of a Word Set stood open when the Learner left its page, so that it is open again when they come
 * back, as from "How to read the sounds". Each visit has its own `entry`, the key of the page in the history,
 * so a page that opens anew knows nothing. In memory only.
 */
export interface OpenWords {
  /** What stood open at that visit. `undefined` when the page is new, and `word` is missing when none was open. */
  of(entry: string | undefined): OpenWordMark | undefined;
  leave(entry: string | undefined, mark: OpenWordMark): void;
}

export interface OpenWordMark {
  readonly word?: string | undefined;
}

export function createOpenWords(): OpenWords {
  const marks = new Map<string, OpenWordMark>();
  return {
    of: (entry) => (entry === undefined ? undefined : marks.get(entry)),
    leave(entry, mark) {
      if (entry !== undefined) marks.set(entry, mark);
    },
  };
}
