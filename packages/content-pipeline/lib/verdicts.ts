import { approvalBlockers, libraryItems, nativeRefuses } from "./library-item.ts";
import type { Library } from "./library.ts";
import type { LibraryCard } from "./map-lines.ts";
import {
  ExportRefusedError,
  parseChatCut,
  parseDecisionExport,
  parseNativeExport,
  type Decision,
  type NativeVerdict,
} from "./parse/library-records.ts";
import { withReplyMeanings } from "./reply-meanings.ts";
import { replyMeaningsHash, replyReadOf } from "./reply-reads.ts";
import { ownerPage, saidText } from "./review-page-data.ts";
import { spokenHash } from "./text-hash.ts";
import { wordsWithOtherTones } from "./tone-check.ts";

/**
 * Turns the file the owner exported from the review page into decisions. This is the only code that
 * makes an approval. A page that no longer matches the library is refused as a whole.
 */
export function ownerDecisions(library: Library, file: string): Library["decisions"] {
  const { page, date, decisions } = parseDecisionExport(file);
  if (page !== ownerPage(library).fingerprint) {
    throw new ExportRefusedError([
      "The library changed after this page was built. Build a new page and decide on that.",
    ]);
  }
  const items = new Map(libraryItems(library).map((item) => [item.id, item]));
  const problems: string[] = [];
  const decided = new Map<string, Decision>(Object.entries(library.decisions));
  for (const { id, textHash, decision, note } of decisions) {
    const item = items.get(id);
    if (item === undefined || (item.hash ?? null) !== textHash) {
      problems.push(`${id} is not on this page with this text.`);
      continue;
    }
    if (decision === "approve") {
      problems.push(
        ...approvalBlockers(item).map((blocker) => `${id} cannot be approved: ${blocker}`),
      );
    }
    if (decision === "change" && note === null) problems.push(`${id} needs a note to be changed.`);
    const said = item.card === undefined ? null : saidText(item.card);
    decided.set(id, { decision, textHash, note, said, date });
  }
  if (problems.length > 0) throw new ExportRefusedError(problems);
  return Object.fromEntries([...decided].toSorted(([one], [other]) => (one < other ? -1 : 1)));
}

/**
 * Adds the phrases and dishes the owner cut in a chat. Each record keeps the question, the owner's own words and the
 * thread, and says that the owner read no text. Nothing else can be decided this way: an approval counts
 * for a live build, so it needs the review page.
 */
export function chatCuts(library: Library, file: string): Library["decisions"] {
  const { date, thread, question, answer, cut } = parseChatCut(file);
  const kinds = new Map(libraryItems(library).map(({ id, brief }) => [id, brief.kind]));
  const problems = cut
    .filter((id) => !["phrase", "dish"].includes(kinds.get(id) ?? ""))
    .map(
      (id) => `${id} is no phrase or dish of the library. A chat can only cut phrases and dishes.`,
    );
  if (problems.length > 0) throw new ExportRefusedError(problems);
  const chat = { thread, question, answer };
  const record = { decision: "cut", textHash: null, note: null, said: null, date, chat } as const;
  const decided = { ...library.decisions, ...Object.fromEntries(cut.map((id) => [id, record])) };
  return Object.fromEntries(
    Object.entries(decided).toSorted(([one], [other]) => (one < other ? -1 : 1)),
  );
}

/**
 * Turns the file the native speaker exported into verdicts on exactly the texts they read. A "yes" to
 * the Sound Spelling of a word whose letters say another tone makes that word an exception. A text is
 * read once, so an old file can never turn a "no" into a "yes". One that was good is read again only
 * when its replies have Word Meanings nobody has read.
 */
export function nativeVerdicts(library: Library, file: string): readonly NativeVerdict[] {
  const { reader, date, verdicts } = parseNativeExport(file);
  const items = new Map(libraryItems(library).map((item) => [item.id, item]));
  const problems = verdicts.flatMap(({ id, textHash, replyMeanings }) => {
    const item = items.get(id);
    if (item?.card === undefined || item.hash !== textHash) {
      return [`${id} changed after it was read.`];
    }
    const card = withReplyMeanings(item.card, library.replyMeanings);
    if ((replyMeanings?.hash ?? null) !== replyMeaningsHash(card)) {
      return [`${id} has other Word Meanings in its replies than the ones that were read.`];
    }
    const isOpen =
      item.native === undefined ||
      (!nativeRefuses(item.native) && replyReadOf(id, card, library.nativeVerdicts) === "unread");
    return isOpen ? [] : [`${id} already has a verdict on this text.`];
  });
  if (problems.length > 0) throw new ExportRefusedError(problems);
  return [
    ...library.nativeVerdicts,
    ...verdicts.flatMap((verdict) => {
      const card = items.get(verdict.id)?.card;
      if (card === undefined) return [];
      const read = {
        spokenHash: spokenHash(card),
        confirmedTones: confirmedTones(card, verdict.marks),
      };
      return [{ ...verdict, ...read, reader, date }];
    }),
  ];
}

function confirmedTones(
  card: LibraryCard,
  marks: NativeVerdict["marks"],
): NativeVerdict["confirmedTones"] {
  if (marks.thai === "no" || marks.soundSpelling === "no") return [];
  return wordsWithOtherTones(card);
}
