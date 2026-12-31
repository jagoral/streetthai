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
import { replyMeaningsHash } from "./reply-reads.ts";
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

/** The verdicts after one more file, and what the person who records it should know. */
export interface NativeAnswers {
  readonly verdicts: readonly NativeVerdict[];
  readonly remarks: readonly string[];
}

/**
 * Turns the file a native speaker exported into verdicts on exactly the texts they read. A "yes" to
 * the Sound Spelling of a word whose letters say another tone makes that word an exception. Several
 * people answer, each file holds everything its reader said so far, and the library goes on changing.
 * So an answer that is recorded already is passed over, and one about an earlier text is left out and
 * named with its note. Every other answer is recorded as it was given. When readers disagree, the "no"
 * stands, because `nativeVerdictOn` puts them together.
 */
export function nativeVerdicts(library: Library, file: string): NativeAnswers {
  const { reader, date, verdicts } = parseNativeExport(file);
  const items = new Map(libraryItems(library).map((item) => [item.id, item]));
  const remarks: string[] = [];
  const added: NativeVerdict[] = [];
  for (const given of verdicts) {
    const item = items.get(given.id);
    const { id, note } = given;
    const shown =
      item?.card && replyMeaningsHash(withReplyMeanings(item.card, library.replyMeanings));
    const isStale = given.replyMeanings !== null && given.replyMeanings.hash !== shown;
    const answer = isStale ? { ...given, replyMeanings: null } : given;
    const isKnown = [given, answer].some((said) =>
      library.nativeVerdicts.some((each) => isSameAnswer(each, said, reader)),
    );
    if (isKnown) continue;
    if (item?.card === undefined || item.hash !== answer.textHash) {
      remarks.push(`${id} changed after it was read. ${note ?? "No note."}`);
      continue;
    }
    if (isStale) {
      remarks.push(`${id} has other Word Meanings in its replies than the ones that were read.`);
    }
    if (item.native !== undefined && nativeRefuses(item.native) && !nativeRefuses(answer)) {
      remarks.push(`${reader} finds the text of ${id} right, but somebody said "no". It stands.`);
    }
    added.push({
      ...answer,
      spokenHash: spokenHash(item.card),
      confirmedTones: confirmedTones(item.card, answer.marks),
      reader,
      date,
    });
  }
  return { verdicts: [...library.nativeVerdicts, ...added], remarks };
}

/** Every recording the native speaker refused, with the card it belongs to and what they wrote. */
export function refusedClips(
  verdicts: readonly NativeVerdict[],
): ReadonlyMap<string, Pick<NativeVerdict, "id" | "note">> {
  return new Map(
    verdicts.flatMap(({ id, note, clips }) =>
      clips.filter(({ mark }) => mark === "no").map(({ url }) => [url, { id, note }] as const),
    ),
  );
}

type NativeAnswer = ReturnType<typeof parseNativeExport>["verdicts"][number];

function isSameAnswer(recorded: NativeVerdict, answer: NativeAnswer, reader: string): boolean {
  return (
    recorded.id === answer.id &&
    recorded.textHash === answer.textHash &&
    recorded.reader === reader &&
    answerText(recorded) === answerText(answer)
  );
}

function answerText({ marks, replyMeanings, clips, note }: NativeAnswer): string {
  const { thai, soundSpelling, tip } = marks;
  const heard = clips.map(({ url, mark }) => `${mark} ${url}`).toSorted();
  return JSON.stringify([
    thai,
    soundSpelling,
    tip,
    replyMeanings?.hash,
    replyMeanings?.mark,
    heard,
    note,
  ]);
}

function confirmedTones(
  card: LibraryCard,
  marks: NativeVerdict["marks"],
): NativeVerdict["confirmedTones"] {
  if (marks.thai === "no" || marks.soundSpelling !== "ok") return [];
  return wordsWithOtherTones(card);
}
