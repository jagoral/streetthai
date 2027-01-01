import { particleScript, type StudioPack } from "@streetthai/content";
import type { Tone } from "@streetthai/ui";
import {
  approvalBlockers,
  isWanted,
  libraryItems,
  mostPoints,
  nativeRefuses,
  reviewPasses,
  type LibraryItem,
} from "./library-item.ts";
import { proposals } from "./data/library-map/proposals.ts";
import { verdicts } from "./data/library-map/verdicts.ts";
import type { Library } from "./library.ts";
import type { LibraryCard } from "./map-lines.ts";
import { reviewCriteria } from "./parse/library-records.ts";
import { withReplyMeanings } from "./reply-meanings.ts";
import { replyMeaningsHash, replyReadOf } from "./reply-reads.ts";
import { hashOf } from "./text-hash.ts";

/** Everything a review page shows. It holds text only, so a page can be built in any browser. */
export interface ReviewPageData {
  /** Changes with anything on the page, so a decision made on an old page is refused. */
  readonly fingerprint: string;
  readonly reader: "owner" | "native";
  readonly topics: readonly ReviewTopic[];
}

export interface ReviewTopic {
  readonly id: string;
  readonly title: string;
  readonly items: readonly ReviewEntry[];
}

export interface ShownLine {
  readonly thai: string;
  readonly words: readonly (readonly ShownSyllable[])[];
  readonly wordMeanings: readonly string[];
}

export interface ShownSyllable {
  readonly soundSpelling: string;
  readonly tone: Tone;
}

export interface ShownReply extends ShownLine {
  readonly meaning: string;
  readonly backTranslation: string | null;
}

/** What an item said, one labelled row for each part a Learner reads. */
export type SaidText = readonly string[];

export interface ReviewEntry {
  readonly id: string;
  readonly textHash: string | null;
  /** Who says it, when that is not the Learner. */
  readonly speaker: string | null;
  readonly intent: string;
  readonly isFree: boolean;
  readonly state: LibraryItem["state"];
  readonly note: string | null;
  readonly meaning: string | null;
  readonly tip: string | null;
  readonly cue: string | null;
  readonly line: ShownLine | null;
  /** The female line, where a woman says other words. */
  readonly female: ShownLine | null;
  readonly backTranslation: string | null;
  readonly replies: readonly ShownReply[];
  /** Which Word Meanings the replies show, or null when they have none. */
  readonly replyMeaningsHash: string | null;
  readonly review: string | null;
  readonly tones: readonly string[];
  readonly native: string | null;
  /** What the library map proposes instead of recording this item. Only the owner decides. */
  readonly proposal: string | null;
  readonly mustBeRead: readonly string[];
  readonly old: SaidText | null;
  /** Why the owner cannot approve this item yet. Empty when they can. */
  readonly blockers: readonly string[];
}

export function ownerPage(library: Library): ReviewPageData {
  return pageOf(library, "owner", libraryItems(library));
}

/**
 * The page of the native speaker: every item they must read and have not read in its current text, and
 * every item whose replies have Word Meanings they have not read.
 */
export function nativePage(library: Library): ReviewPageData {
  const { nativeList, nativeVerdicts, replyMeanings } = library;
  const unread = libraryItems(library).filter(({ id, card, native, state, wasRefused }) => {
    if (card === undefined || !isWanted({ state })) return false;
    if (native !== undefined && nativeRefuses(native)) return false;
    const mustBeRead = wasRefused || nativeList.required[id] !== undefined;
    const shown = withReplyMeanings(card, replyMeanings);
    return (
      (native === undefined && mustBeRead) || replyReadOf(id, shown, nativeVerdicts) === "unread"
    );
  });
  return pageOf(library, "native", unread);
}

/** What the library map proposes instead of recording an item, or null. */
export function proposalOf(id: string): string | null {
  const verdict = verdicts.find((each) => each.id === id);
  if (verdict?.verdict === "replace") {
    return `Cut. The map replaced it with ${verdict.replacedBy}. ${verdict.reason}`;
  }
  const proposal = proposals.find((each) => each.id === id);
  return proposal === undefined ? null : `${proposal.decision}. ${proposal.reason}`;
}

/** Everything a Learner reads of an item, one labelled row each, to show beside a later change. */
export function saidText(card: LibraryCard): SaidText {
  const { male, female } = "slug" in card ? card.sentences : card.lines;
  return [
    `Meaning: ${meaningOf(card)}`,
    ...spelled("He says", male),
    ...spelled("She says", female),
    ...("tip" in card ? [`Tip: ${card.tip}`] : []),
    ...("cue" in card && card.cue !== undefined ? [`Said when: ${card.cue}`] : []),
    ...("replyVariants" in card
      ? card.replyVariants.flatMap(({ meaning, lines }, index) => [
          `Reply ${index + 1}: ${meaning}`,
          ...spelled(`Reply ${index + 1}, he says`, lines.male),
          ...spelled(`Reply ${index + 1}, she says`, lines.female),
        ])
      : []),
  ];
}

function pageOf(
  library: Library,
  reader: ReviewPageData["reader"],
  items: readonly LibraryItem[],
): ReviewPageData {
  const topics = library.manifest.topics
    .map(({ id, title }) => ({
      id,
      title,
      items: items.filter(({ topic }) => topic.id === id).map((item) => entryOf(item, library)),
    }))
    .filter((topic) => topic.items.length > 0);
  return { fingerprint: hashOf({ reader, topics }), reader, topics };
}

function entryOf(item: LibraryItem, { nativeList, replyMeanings }: Library): ReviewEntry {
  const card = explained(item.card, replyMeanings);
  const { id, hash, brief, decision, review, native, tones, state } = item;
  const lines = card === undefined ? undefined : "slug" in card ? card.sentences : card.lines;
  const male = lines?.male === undefined ? null : shownLine(lines.male);
  const female = lines?.female === undefined ? null : shownLine(lines.female);
  const isPhrase = card !== undefined && "replyVariants" in card;
  return {
    id,
    textHash: hash ?? null,
    speaker: brief.kind === "word" ? (brief.speaker ?? null) : null,
    intent: intentOf(brief),
    isFree: brief.kind === "phrase" && item.topic.about?.access === "free",
    state,
    note: decision?.note ?? null,
    meaning: card === undefined ? null : meaningOf(card),
    tip: isPhrase ? card.tip : null,
    cue: isPhrase ? (card.cue ?? null) : null,
    line: male ?? female,
    female:
      male !== null && female !== null && differsByMoreThanParticle(male, female) ? female : null,
    backTranslation: review?.backTranslation.line ?? null,
    replies: isPhrase
      ? card.replyVariants.map((reply, index) => ({
          ...shownLine(reply.lines.male),
          meaning: reply.meaning,
          backTranslation: review?.backTranslation.replies[index] ?? null,
        }))
      : [],
    replyMeaningsHash: card === undefined ? null : replyMeaningsHash(card),
    review: review === undefined ? null : reviewText(review),
    tones: tones.map(
      ({ word, written, derived }) =>
        `"${word}" is written ${written}, its letters say ${derived}.`,
    ),
    native: native === undefined ? null : nativeText(native),
    proposal: proposalOf(id),
    mustBeRead: nativeList.required[id] ?? [],
    old: oldTextOf(item),
    blockers: approvalBlockers(item),
  };
}

/** The card with the Word Meanings of its replies, which the library keeps apart from its text. */
function explained(
  card: LibraryCard | undefined,
  replyMeanings: Library["replyMeanings"],
): LibraryCard | undefined {
  return card && withReplyMeanings(card, replyMeanings);
}

function oldTextOf({ card, hash, decision, published }: LibraryItem): SaidText | null {
  if (card === undefined) return null;
  const now = JSON.stringify(saidText(card));
  const decided = decision?.textHash === hash ? null : (decision?.said ?? null);
  const live = published === undefined ? null : saidText(published);
  return [decided, live].find((old) => old !== null && JSON.stringify(old) !== now) ?? null;
}

function meaningOf(card: LibraryCard): string {
  if ("slug" in card) return card.name;
  return "amount" in card ? `${card.amount} baht` : card.meaning;
}

function intentOf(brief: LibraryItem["brief"]): string {
  switch (brief.kind) {
    case "phrase":
    case "word":
      return brief.intent;
    case "price":
      return `Say ${brief.amount} baht, ${brief.reading} reading.`;
    case "dish":
      return `Order ${brief.name}: ${brief.description}.`;
  }
}

function reviewText({ scores, problems, better }: NonNullable<LibraryItem["review"]>): string {
  const points = reviewCriteria.map((criterion) => scores[criterion]);
  const total = points.reduce((sum, point) => sum + point, 0);
  return [
    `${reviewPasses({ scores }) ? "Passed" : "Failed"} with ${total} of ${mostPoints}.`,
    ...problems,
    ...(better === null ? [] : [`Would say: ${better}`]),
  ].join(" ");
}

function nativeText({ marks, note, reader, date }: NonNullable<LibraryItem["native"]>): string {
  const wrong = [
    marks.thai === "no" && "the Thai",
    marks.soundSpelling === "no" && "the Sound Spelling",
    marks.tip === "no" && "the tip",
  ].filter((part) => typeof part === "string");
  const verdict = wrong.length === 0 ? "Good" : `No to ${wrong.join(" and ")}`;
  return `${verdict} (${reader}, ${date})${note === null ? "" : `: ${note}`}`;
}

type SpokenLine = StudioPack["dishes"][number]["sentences"]["male"];

type SpelledLine = Pick<SpokenLine, "thai" | "syllables"> &
  Partial<Pick<SpokenLine, "wordMeanings">>;

function spelled(label: string, line: SpelledLine | undefined): readonly string[] {
  if (line === undefined) return [];
  const { thai, words, wordMeanings } = shownLine(line);
  const sound = words.map((word) => word.map(({ soundSpelling }) => soundSpelling).join("-"));
  return [
    `${label}: ${thai}`,
    `${label}, Sound Spelling: ${sound.join(" ")}`,
    ...(wordMeanings.length === 0 ? [] : [`${label}, Word Meanings: ${wordMeanings.join(", ")}`]),
  ];
}

function shownLine(line: SpelledLine): ShownLine {
  const words: ShownSyllable[][] = [];
  for (const [index, { soundSpelling, tone }] of line.syllables.entries()) {
    const syllable = { soundSpelling, tone };
    if (line.syllables[index - 1]?.joinsNext === true) words.at(-1)?.push(syllable);
    else words.push([syllable]);
  }
  return { thai: line.thai, words, wordMeanings: line.wordMeanings ?? [] };
}

function differsByMoreThanParticle(male: ShownLine, female: ShownLine): boolean {
  const withoutEnding = ({ thai }: ShownLine) =>
    Object.values(particleScript).reduce(
      (said, particle) => (said.endsWith(particle) ? said.slice(0, -particle.length) : said),
      thai,
    );
  return withoutEnding(male) !== withoutEnding(female);
}
