import type { SmallWord, WhoActs } from "@streetthai/talk/acts";

/** A small word that the shelf can act. */
export type ShelfWord = (typeof shelfWords)[number];

/** The word of a line that the shelf acts. When a line has two, the first one decides. */
export function shelfWordOf(who: WhoActs | undefined): ShelfWord | undefined {
  const first = who?.does?.[0];
  return shelfWords.find((word) => word === first);
}

const shelfWords = [
  "not",
  "too-much",
  "not-yet",
  "already",
  "already-eaten",
] as const satisfies readonly SmallWord[];
