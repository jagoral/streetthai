import type { PriceItem } from "@streetthai/content";
import { verdicts } from "./data/library-map/verdicts.ts";
import {
  isWanted,
  libraryItems,
  nativeRefuses,
  reviewPasses,
  type LibraryItem,
} from "./library-item.ts";
import type { Library } from "./library.ts";
import { beforeTheMap } from "./map-manifest.ts";
import { saidText } from "./review-page-data.ts";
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
 * today's checks, the blind review or the native speaker, those the owner wants changed, prices and phrases
 * of the map published before there were Word Meanings, and those in `rewrite`. Held and cut items wait.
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
  const problems = [
    ...textProblems,
    ...(isFailed ? ["The blind reviewer failed it.", ...review.problems] : []),
    ...(isFailed && review.better !== null ? [`The reviewer would say: ${review.better}`] : []),
    ...(native !== undefined && nativeRefuses(native)
      ? [`The native speaker refused it${native.note === null ? "." : `: ${native.note}`}`]
      : []),
    ...(wantsChange ? [`The owner wants a change: ${decision.note ?? "no note."}`] : []),
  ];
  return problems.length > 0 ? problems : wordMeaningReasons(item);
}

/**
 * Asks for the card Learners have now, unless the map changed what it says, because its clips are used
 * again only while its Thai is equal.
 */
function wordMeaningReasons({ id, card, topic }: LibraryItem): readonly string[] {
  if (card !== undefined && "amount" in card) return priceMeaningReasons(card);
  if (card === undefined || !("replyVariants" in card) || topic.id === beforeTheMap) return [];
  if (card.lines.male.wordMeanings !== undefined) return [];
  const verdict = verdicts.find((each) => each.id === id)?.verdict;
  if (verdict === "replace") return [];
  if (verdict === "change") {
    return ["The published card says something else than this brief. Write a new one."];
  }
  return [
    "The published card has no Word Meanings. Write it again with a meaning for each word of the line, and keep its Thai, Sound Spelling, replies and meanings exactly. Change its tip only where the tip is wrong or unclear. The card says:",
    ...saidText(card),
  ];
}

function priceMeaningReasons(card: PriceItem): readonly string[] {
  if (Object.values(card.lines).every(({ wordMeanings }) => wordMeanings !== undefined)) return [];
  return [
    "The published price has no Word Meanings. Write it again with a meaning for each word, split into words as the rules say. Keep its Thai and the Sound Spelling and tone of each syllable exactly, because its clips are kept. The price says:",
    ...saidText(card),
  ];
}
