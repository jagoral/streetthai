import { proposalOf } from "./review-page-data.ts";
import {
  humanObjections,
  isWanted,
  libraryItems,
  reviewPasses,
  type LibraryItem,
} from "./library-item.ts";
import type { Library } from "./library.ts";
import type { AiApproval } from "./parse/library-records.ts";
import { secondReaders } from "./data/second-readers.ts";
import { isAboutAllergy, safetyDoubts } from "./safety.ts";
import { secondReadDoubts } from "./second-reads.ts";
import { evidenceDoubts } from "./word-evidence.ts";

/**
 * Decides for testers about every text that nobody held or cut, from what the checks and the AI
 * reviewers found. A doubt that can be wrong Thai holds the item, and every smaller one is kept as a
 * reason for the native speaker. A text that waits for a reader gets no record. It never writes a
 * decision or a verdict of a person. A record that would say the same again keeps its date.
 */
export function aiApprovals(library: Library, date: string): Library["aiApprovals"] {
  const decided = libraryItems(library)
    .filter(isWanted)
    .flatMap((item) => {
      const approval = approvalOf(item, date);
      if (approval === undefined) return [];
      const before = library.aiApprovals[item.id];
      const isSame =
        before !== undefined &&
        JSON.stringify({ ...before, date }) === JSON.stringify({ ...approval, date });
      return [[item.id, isSame ? before : approval] as const];
    });
  return Object.fromEntries(decided.toSorted(([one], [other]) => (one < other ? -1 : 1)));
}

/** Why AI cannot approve this text, whatever a stored approval says. The gate asks this again. */
export function aiBlockers(item: LibraryItem): readonly string[] {
  const { id, card, review, unprovenTones } = item;
  if (card === undefined) return ["It has no text that passes the checks."];
  const proposal = proposalOf(id);
  return [
    ...(review === undefined ? ["The blind reviewer has not read this text."] : []),
    ...(review !== undefined && !reviewPasses(review)
      ? ["The blind reviewer failed it.", ...review.problems]
      : []),
    ...unprovenTones.map(
      ({ word, written, derived }) =>
        `"${word}" is written ${written} but spelled ${derived}, and no dictionary we have confirms it.`,
    ),
    ...evidenceDoubts(card, item.evidence).serious,
    ...secondReadDoubts(item).serious,
    ...safetyDoubts(id, card),
    ...(proposal === null ? [] : [`The library map proposes: ${proposal}`]),
  ];
}

function approvalOf(item: LibraryItem, date: string): AiApproval | undefined {
  const { card, hash, review, tones, wasRefused, secondReads, evidence } = item;
  if (card === undefined || hash === undefined || review === undefined) return undefined;
  const isRead = Object.keys(secondReaders).every((id) =>
    secondReads.some(({ reader }) => reader === id),
  );
  if (!isRead && !isAboutAllergy(card)) return undefined;
  const blockers = [...humanObjections(item), ...aiBlockers(item)];
  const doubts = [
    ...(wasRefused ? ["It is a new text for one the native speaker refused."] : []),
    ...tones.map(
      ({ word, written, derived }) =>
        `"${word}" is said ${written}, although its letters say ${derived}.`,
    ),
    ...review.problems,
    ...evidenceDoubts(card, evidence).small,
    ...secondReadDoubts(item).small,
  ];
  const reasons = [...new Set([...blockers, ...doubts])];
  return {
    textHash: hash,
    verdict: blockers.length > 0 ? "hold" : "approve",
    risk: blockers.length > 0 ? "high" : doubts.length > 0 ? "medium" : "low",
    reasons,
    scores: review.scores,
    reviewers: [
      "Text and tone checks",
      "Dictionary (Wiktionary) and film subtitles (OpenSubtitles)",
      "Blind reviewer (Claude Opus)",
      ...secondReads.map(({ reader }) => secondReaders[reader].name),
    ],
    date,
  };
}
