import type { BriefedItem } from "./briefed-items.ts";
import type { LibraryTexts } from "./parse/library-texts.ts";
import type { WriterReasons } from "./writer-desk.ts";

export interface KnownTexts {
  readonly texts: LibraryTexts;
  /** Ids of items already published, whose text stands until somebody asks for a new one. */
  readonly published: readonly string[];
  /** Ids to write again although they have a text. */
  readonly rewrite: readonly string[];
}

/** Thrown when somebody asks to rewrite an item that has no brief. */
export class UnknownItemError extends Error {
  constructor(ids: readonly string[]) {
    super(`The library has no ${ids.join(", ")}.`);
    this.name = "UnknownItemError";
  }
}

/**
 * The items a writer must write, each with its reasons: those without a text, those whose stored text
 * no longer passes today's checks, and those in `rewrite`.
 */
export function missingTexts(
  items: readonly BriefedItem[],
  { texts, published, rewrite }: KnownTexts,
): WriterReasons {
  const unknown = rewrite.filter((id) => !items.some((item) => item.id === id));
  if (unknown.length > 0) throw new UnknownItemError(unknown);
  const wanted = new Map<string, readonly string[]>();
  for (const { id, check } of items) {
    const answer = texts.get(id);
    const result = answer === undefined ? undefined : check(answer);
    if (result?.ok === false) wanted.set(id, result.problems);
    else if (rewrite.includes(id) || (result === undefined && !published.includes(id))) {
      wanted.set(id, []);
    }
  }
  return wanted;
}
