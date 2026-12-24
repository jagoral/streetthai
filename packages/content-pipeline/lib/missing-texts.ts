import {
  isWanted,
  libraryItems,
  nativeRefuses,
  reviewPasses,
  type LibraryItem,
} from "./library-item.ts";
import type { Library } from "./library.ts";
import type { WriterReasons } from "./writer-desk.ts";

/** A text the blind reviewer failed this many times is not written again. People decide about it. */
export const maxFailedReviews = 3;

/** Thrown when somebody asks to rewrite an item that has no brief. */
export class UnknownItemError extends Error {
  constructor(ids: readonly string[]) {
    super(`The library has no ${ids.join(", ")}.`);
    this.name = "UnknownItemError";
  }
}

/**
 * The items a writer must write, each with its reasons: those without a text, those whose text fails
 * today's checks, the blind review or the native speaker, those the owner wants changed, and those in
 * `rewrite`. Held and cut items wait.
 */
export function missingTexts(library: Library, rewrite: readonly string[] = []): WriterReasons {
  const items = libraryItems(library);
  const unknown = rewrite.filter((id) => !items.some((item) => item.id === id));
  if (unknown.length > 0) throw new UnknownItemError(unknown);
  return new Map(
    items.filter(isWanted).flatMap((item) => {
      const reasons = reasonsFor(item, library);
      const mustBeWritten =
        reasons.length > 0 || item.card === undefined || rewrite.includes(item.id);
      return mustBeWritten ? [[item.id, reasons] as const] : [];
    }),
  );
}

function reasonsFor(item: LibraryItem, { reviews }: Library): readonly string[] {
  const { id, hash, textProblems, review, native, decision } = item;
  const failures = (reviews[id] ?? []).filter((each) => !reviewPasses(each)).length;
  const isFailed =
    review !== undefined &&
    !reviewPasses(review) &&
    native === undefined &&
    failures < maxFailedReviews;
  const wantsChange = decision?.decision === "change" && decision.textHash === (hash ?? null);
  return [
    ...textProblems,
    ...(isFailed ? ["The blind reviewer failed it.", ...review.problems] : []),
    ...(isFailed && review.better !== null ? [`The reviewer would say: ${review.better}`] : []),
    ...(native !== undefined && nativeRefuses(native)
      ? [`The native speaker refused it${native.note === null ? "." : `: ${native.note}`}`]
      : []),
    ...(wantsChange ? [`The owner wants a change: ${decision.note ?? "no note."}`] : []),
  ];
}
