import type { LibraryCard } from "./map-lines.ts";
import type { NativeVerdict } from "./parse/library-records.ts";
import { hashOf } from "./text-hash.ts";

/** What the native speaker said about the Word Meanings a card gives in its replies. */
export type ReplyRead = "nothing to read" | "unread" | "good" | "refused";

/**
 * A hash of the replies of a card with their Word Meanings, or null when no reply has any. They stand
 * outside `textHash`, so a native verdict on them is tied to this one.
 */
export function replyMeaningsHash(card: LibraryCard): string | null {
  if (!("replyVariants" in card)) return null;
  const replies = card.replyVariants.map(({ meaning, lines }) => ({
    meaning,
    said: [lines.male, lines.female].map(({ thai, wordMeanings }) => ({ thai, wordMeanings })),
  }));
  const isExplained = replies.some(({ said }) =>
    said.some(({ wordMeanings }) => wordMeanings !== undefined),
  );
  return isExplained ? hashOf(replies) : null;
}

/** What the native speakers say about exactly the Word Meanings the replies of a card have now. A "no" stands. */
export function replyReadOf(
  id: string,
  card: LibraryCard,
  verdicts: readonly NativeVerdict[],
): ReplyRead {
  const hash = replyMeaningsHash(card);
  if (hash === null) return "nothing to read";
  const marks = verdicts.flatMap(({ id: read, replyMeanings }) =>
    read === id && replyMeanings?.hash === hash ? [replyMeanings.mark] : [],
  );
  if (marks.length === 0) return "unread";
  return marks.includes("no") ? "refused" : "good";
}
