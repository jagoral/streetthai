import { type StudioPack } from "@streetthai/content";
import { briefedItem, type BriefedItem } from "./briefed-items.ts";
import { toneEvidence } from "./data/tone-evidence.ts";
import { fixedToneExceptions, type ToneException } from "./data/tone-rules.ts";
import type { Library } from "./library.ts";
import type { LibraryCard } from "./map-lines.ts";
import {
  reviewCriteria,
  type AiApproval,
  type Decision,
  type NativeVerdict,
  type Review,
} from "./parse/library-records.ts";
import type { SecondRead } from "./parse/second-reads.ts";
import type { ManifestItem, Topic } from "./parse/manifest.ts";
import { spokenHash, textHash } from "./text-hash.ts";
import { cardToneMismatches, type ToneMismatch } from "./tone-check.ts";

export type ItemState = "undecided" | "approved" | "held" | "cut";

/** The one record of an item: its text, and what everybody said about exactly that text. */
export interface LibraryItem extends BriefedItem {
  readonly topic: Topic;
  readonly brief: ManifestItem;
  /** The checked text, or the published card while nobody has written a new one. */
  readonly card: LibraryCard | undefined;
  readonly hash: string | undefined;
  /** What today's checks find wrong with the stored answer. */
  readonly textProblems: readonly string[];
  /** The card Learners have now. */
  readonly published: LibraryCard | undefined;
  /** Tones the letters contradict and no native speaker has confirmed. */
  readonly tones: readonly ToneMismatch[];
  /** Those of `tones` that no dictionary confirms either. AI cannot approve a text with one. */
  readonly unprovenTones: readonly ToneMismatch[];
  /** The AI approval of this text, or its hold. */
  readonly ai: AiApproval | undefined;
  /** The blind review of this text. */
  readonly review: Review | undefined;
  /** What the dictionary and the subtitles say, for all items together. */
  readonly evidence: Library["evidence"];
  /** What each second reader said about this text. */
  readonly secondReads: readonly SecondRead[];
  /** What the native speakers said about this text. */
  readonly native: NativeVerdict | undefined;
  /** Whether the native speaker refused this text, or its main line under another tip or reply. */
  readonly isRefused: boolean;
  /** Whether the native speaker refused an earlier text of this item. */
  readonly wasRefused: boolean;
  /** The owner's latest decision, which may be about an earlier text. */
  readonly decision: Decision | undefined;
  readonly state: ItemState;
  /** Whether the text changed after the owner approved it. */
  readonly hasChanged: boolean;
}

/**
 * Puts together the record of every item, in the order of the manifest. A library never changes, so its
 * items are worked out once, however many questions are asked about them.
 */
export function libraryItems(library: Library): readonly LibraryItem[] {
  const known = itemsOf.get(library) ?? allItems(library);
  itemsOf.set(library, known);
  return known;
}

/** Every card of a pack by its id, a dish by its slug. */
export function cardsOf(pack: StudioPack): readonly (readonly [string, LibraryCard])[] {
  return [
    ...[...pack.phrases, ...pack.prices, ...pack.words].map((card) => [card.id, card] as const),
    ...pack.dishes.map((dish) => [dish.slug, dish] as const),
  ];
}

/** The points of a review without a fault: 2 for each criterion. */
export const mostPoints = 2 * reviewCriteria.length;

const fewestPoints = 12;

/** A review fails a text for any 0, and for fewer than `fewestPoints` of `mostPoints`. */
export function reviewPasses({ scores }: Pick<Review, "scores">): boolean {
  const points = Object.values(scores);
  return !points.includes(0) && points.reduce((total, point) => total + point, 0) >= fewestPoints;
}

/** Whether the native speaker said "no" to any part. */
export function nativeRefuses({ marks }: Pick<NativeVerdict, "marks">): boolean {
  return Object.values(marks).includes("no");
}

/** Whether somebody read every part of the text. */
export function isFullyRead({ marks }: Pick<NativeVerdict, "marks">): boolean {
  return marks.soundSpelling !== "unread";
}

/**
 * What all native speakers together say about one text. One reads the Sound Spelling another left
 * unread, and a "no" of anybody stands.
 */
export function nativeVerdictOn(
  verdicts: NativeVerdicts,
  id: string,
  hash: string | undefined,
): NativeVerdict | undefined {
  const own = verdicts.filter((each) => each.id === id && each.textHash === hash);
  const said = own.findLast(nativeRefuses) ?? own.at(-1);
  if (said === undefined) return undefined;
  return {
    ...said,
    marks: {
      thai: own.some(({ marks }) => marks.thai === "no") ? "no" : "ok",
      soundSpelling:
        strongestFirst.find((mark) => own.some(({ marks }) => marks.soundSpelling === mark)) ??
        "unread",
      tip: own.some(({ marks }) => marks.tip === "no") ? "no" : "ok",
    },
  };
}

/**
 * The published cards whose Thai or Sound Spelling the native speaker refused, as Learners have them
 * now. A refused tip can wait for its new text.
 */
export function refusedCards({ published, nativeVerdicts }: Library): ReadonlySet<string> {
  const cards = new Map(published.flatMap(cardsOf));
  return new Set(
    [...cards].flatMap(([id, card]) => (saysRefused(id, card, nativeVerdicts) ? [id] : [])),
  );
}

/**
 * Why no AI approval counts: the owner asked for another text than this one, or the native speaker
 * refused it.
 */
export function humanObjections({ decision, hash, isRefused }: LibraryItem): readonly string[] {
  const wantsAnother = decision?.decision === "change" && decision.textHash === (hash ?? null);
  return [
    ...(wantsAnother ? [`The owner wants another text: ${decision.note ?? "no note."}`] : []),
    ...(isRefused ? ["The native speaker refused this text."] : []),
  ];
}

/** Whether an item is still meant to be recorded, so not held and not cut. */
export function isWanted({ state }: Pick<LibraryItem, "state">): boolean {
  return state === "undecided" || state === "approved";
}

/** Why an item cannot be approved, whoever asks. */
export function approvalBlockers(item: LibraryItem): readonly string[] {
  return [
    ...(item.card === undefined ? ["It has no text that passes the checks."] : []),
    ...(item.card !== undefined && item.review === undefined
      ? ["The blind reviewer has not read this text."]
      : []),
    ...(item.isRefused ? ["The native speaker refused this text."] : []),
    ...item.tones.map(
      ({ word, written, derived }) =>
        `"${word}" is written ${written} but spelled ${derived}, and no native speaker has confirmed it.`,
    ),
  ];
}

/** A "no" outweighs an "ok", and both outweigh a part that nobody read. */
const strongestFirst = ["no", "ok", "unread"] as const;

const itemsOf = new WeakMap<Library, readonly LibraryItem[]>();

function allItems(library: Library): readonly LibraryItem[] {
  const exceptions = [
    ...fixedToneExceptions,
    ...library.nativeVerdicts.flatMap(({ confirmedTones, ...read }) => {
      const marks = nativeVerdictOn(library.nativeVerdicts, read.id, read.textHash)?.marks;
      return marks?.thai === "no" || marks?.soundSpelling === "no" ? [] : confirmedTones;
    }),
  ];
  const published = new Map(library.published.flatMap(cardsOf));
  return library.manifest.topics.flatMap((topic) =>
    topic.items.map((brief) => libraryItem({ library, topic, brief, exceptions, published })),
  );
}

type NativeVerdicts = readonly NativeVerdict[];

function isRefusedCard(id: string, card: LibraryCard, verdicts: NativeVerdicts): boolean {
  const hash = textHash(card);
  const verdict = nativeVerdictOn(verdicts, id, hash);
  return (verdict !== undefined && nativeRefuses(verdict)) || saysRefused(id, card, verdicts);
}

/** Whether the last verdict on exactly this main line was a "no" to its Thai or Sound Spelling. */
function saysRefused(id: string, card: LibraryCard, verdicts: NativeVerdicts): boolean {
  const spoken = spokenHash(card);
  const said = verdicts.filter((each) => each.id === id && each.spokenHash === spoken);
  const lastWord = (verdict: NativeVerdict | undefined) =>
    nativeVerdictOn(verdicts, id, verdict?.textHash)?.marks;
  return (
    lastWord(said.at(-1))?.thai === "no" ||
    lastWord(said.findLast(isFullyRead))?.soundSpelling === "no"
  );
}

interface ItemSource {
  readonly library: Library;
  readonly topic: Topic;
  readonly brief: ManifestItem;
  readonly exceptions: readonly ToneException[];
  readonly published: ReadonlyMap<string, LibraryCard>;
}

function libraryItem(source: ItemSource): LibraryItem {
  const { library, topic, brief, exceptions } = source;
  const briefed = briefedItem(brief);
  const published = source.published.get(brief.id);
  const { card, textProblems } = currentText(briefed, library.texts.get(brief.id), published);
  const hash = card === undefined ? undefined : textHash(card);
  const verdicts = library.nativeVerdicts.filter(({ id }) => id === brief.id);
  const decision = library.decisions[brief.id];
  const ai = library.aiApprovals[brief.id];
  const isSameText = decision?.textHash === hash;
  const tones = card === undefined ? [] : cardToneMismatches(card, exceptions);
  return {
    ...briefed,
    topic,
    brief,
    card,
    hash,
    textProblems,
    published,
    tones,
    unprovenTones:
      card === undefined || tones.length === 0
        ? []
        : cardToneMismatches(card, [...exceptions, ...toneEvidence]),
    ai: ai?.textHash === hash ? ai : undefined,
    review: library.reviews[brief.id]?.findLast((review) => review.textHash === hash),
    evidence: library.evidence,
    secondReads: latestReads(library.secondReads[brief.id] ?? [], hash),
    native: nativeVerdictOn(verdicts, brief.id, hash),
    isRefused: card !== undefined && isRefusedCard(brief.id, card, verdicts),
    wasRefused: verdicts.some((verdict) => verdict.textHash !== hash && nativeRefuses(verdict)),
    decision,
    state: stateOf(decision, isSameText),
    hasChanged: decision?.decision === "approve" && !isSameText,
  };
}

function latestReads(
  reads: readonly SecondRead[],
  hash: string | undefined,
): readonly SecondRead[] {
  const latest = new Map(
    reads.filter((read) => read.textHash === hash).map((read) => [read.reader, read]),
  );
  return [...latest.values()];
}

function stateOf(decision: Decision | undefined, isSameText: boolean): ItemState {
  switch (decision?.decision) {
    case "hold":
      return "held";
    case "cut":
      return "cut";
    case "approve":
      return isSameText ? "approved" : "undecided";
    case "change":
    case undefined:
      return "undecided";
  }
}

type CurrentText = Pick<LibraryItem, "card" | "textProblems">;

function currentText(
  { check }: BriefedItem,
  answer: string | undefined,
  published: LibraryCard | undefined,
): CurrentText {
  if (answer === undefined) return { card: published, textProblems: [] };
  const result = check(answer);
  if (!result.ok) return { card: undefined, textProblems: result.problems };
  return { card: withRowBreak(result.item, published), textProblems: [] };
}

/** Where the first of two rows ends is set once a phrase is drawn, and holds while its Thai does. */
function withRowBreak(card: LibraryCard, published: LibraryCard | undefined): LibraryCard {
  if (!("replyVariants" in card) || published === undefined || !("replyVariants" in published)) {
    return card;
  }
  const { firstRow } = published;
  const isSame = card.lines.male.thai === published.lines.male.thai;
  return isSame && firstRow !== undefined ? { ...card, firstRow } : card;
}
