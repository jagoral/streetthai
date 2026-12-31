import type { ReplyVariant, Voice } from "@streetthai/content";
import { listeningDoubts, toneQuestion, type Asked } from "./data/listening-doubts.ts";
import { nativeTopicNames } from "./data/native-topic-names.ts";
import { nativeCues, nativeFamilySituations, nativeSituations } from "./data/native-situations.ts";
import { nativeDoubts, type NativeDoubt } from "./data/native-doubts.ts";
import {
  isFullyRead,
  isWanted,
  libraryItems,
  nativeRefuses,
  type LibraryItem,
} from "./library-item.ts";
import type { Library } from "./library.ts";
import type { LibraryCard } from "./map-lines.ts";
import { withReplyMeanings } from "./reply-meanings.ts";
import { replyMeaningsHash, replyReadOf } from "./reply-reads.ts";
import { meaningOf, shownLine, type ShownLine } from "./review-page-data.ts";
import { textHash } from "./text-hash.ts";

/** Everything the native speaker's page shows: what they must read and hear, and nothing AI decided. */
export interface NativePageData {
  readonly topics: readonly NativeTopic[];
}

export interface NativeTopic {
  readonly id: string;
  readonly title: Asked;
  /** Free phrases come first, because every visitor of the app reads them. */
  readonly isFree: boolean;
  readonly items: readonly NativeCard[];
}

export interface NativeCard {
  readonly id: string;
  readonly textHash: string;
  readonly meaning: string;
  /** The moment in which somebody says it, or null for a word that has none. */
  readonly saidWhen: Asked | null;
  readonly tip: string | null;
  readonly lines: readonly NativeLine[];
  readonly replies: readonly NativeReply[];
  /** Which Word Meanings the replies show, or null when they have none. */
  readonly replyMeaningsHash: string | null;
  /** What we are not sure about, for this reader to settle. */
  readonly questions: readonly Asked[];
  /** What to listen for in the recordings, for somebody who can hear them now. */
  readonly listenFor: readonly Asked[];
  /** Tones our Sound Spelling writes against the letters, for somebody who reads it. */
  readonly toneQuestions: readonly Asked[];
}

export interface NativeReply {
  readonly meaning: string;
  readonly lines: readonly NativeLine[];
}

/** One text with the voices that say it. A man and a woman share a line when they say the same. */
export interface NativeLine extends ShownLine {
  readonly voices: readonly NativeVoice[];
}

export interface NativeVoice {
  readonly voice: Voice;
  /** The recording of exactly this text, or null while there is none. */
  readonly clip: string | null;
}

/**
 * The page of the native speaker: every item they must read and have not read in its current text, and
 * every item whose replies have Word Meanings they have not read. Open questions stand first and texts
 * without a recording last. Words that only test the voice are left out.
 */
export function nativePage(library: Library): NativePageData {
  const cards = libraryItems(library).flatMap((item) => {
    const card = item.topic.isTestOnly ? undefined : unreadCard(item, library);
    return card === undefined ? [] : [{ topic: item.topic, card }];
  });
  const asked = cards.filter(({ card }) => isAsked(card));
  const others = cards.filter(({ card }) => !isAsked(card));
  const heard = others.filter(({ card }) => !isSilent(card));
  const topics = library.manifest.topics.map((topic) => ({
    id: topic.id,
    title: nameOf(topic.id, topic.title),
    isFree: topic.about?.access === "free",
    items: heard.filter((each) => each.topic.id === topic.id).map(({ card }) => card),
  }));
  const extra = (id: string, items: typeof cards) => ({
    id,
    title: nameOf(id, id),
    isFree: false,
    items: items.map(({ card }) => card),
  });
  const silent = others.filter(({ card }) => isSilent(card));
  return {
    topics: [extra("our-questions", asked), ...topics, extra("no-recording", silent)].filter(
      ({ items }) => items.length > 0,
    ),
  };
}

function nameOf(id: string, title: string): Asked {
  return { en: title, th: title, ...nativeTopicNames[id] };
}

function isAsked({ questions, listenFor, toneQuestions }: NativeCard): boolean {
  return questions.length + listenFor.length + toneQuestions.length > 0;
}

function isSilent({ lines }: NativeCard): boolean {
  return lines.every(({ voices }) => voices.every(({ clip }) => clip === null));
}

function unreadCard(item: LibraryItem, library: Library): NativeCard | undefined {
  const { id, card, hash, native, state, wasRefused, published, tones } = item;
  if (card === undefined || hash === undefined || !isWanted({ state })) return undefined;
  if (native !== undefined && nativeRefuses(native)) return undefined;
  const asked = (doubts: readonly NativeDoubt[]) =>
    doubts.filter((each) => each.id === id).map(({ doubt }) => doubt);
  const questions = asked(nativeDoubts);
  const toneQuestions = tones.map(toneQuestion);
  const recorded = published !== undefined && textHash(published) === hash ? published : undefined;
  const said = nativeLines(linesOf(card), recorded && linesOf(recorded));
  const judged = new Set(
    library.nativeVerdicts.flatMap(({ clips }) => clips.map(({ url }) => url)),
  );
  const isUnheard = said.some(({ voices }) =>
    voices.some(({ clip }) => clip !== null && !judged.has(clip)),
  );
  const listenFor = isUnheard ? asked(listeningDoubts) : [];
  const isRequired =
    wasRefused || library.nativeList.required[id] !== undefined || questions.length > 0;
  const shown = withReplyMeanings(card, library.replyMeanings);
  const isUnread =
    listenFor.length > 0 ||
    ((native === undefined || !isFullyRead(native)) && isRequired) ||
    replyReadOf(id, shown, library.nativeVerdicts) === "unread";
  if (!isUnread) return undefined;
  const { cue = null, tip = null } = "replyVariants" in shown ? shown : {};
  const recordedReplies = recorded === undefined ? [] : repliesOf(recorded);
  return {
    id,
    textHash: hash,
    meaning: meaningOf(shown),
    saidWhen: situationOf(id, cue),
    tip,
    lines: said,
    replies: repliesOf(shown).map(({ meaning, lines }, index) => ({
      meaning,
      lines: nativeLines(lines, recordedReplies[index]?.lines),
    })),
    replyMeaningsHash: replyMeaningsHash(shown),
    questions,
    listenFor,
    toneQuestions,
  };
}

function situationOf(id: string, cue: string | null): Asked | null {
  if (cue !== null) return { en: cue, th: nativeCues[id] ?? cue };
  const family = nativeFamilySituations.find(([start]) => id.startsWith(start));
  return nativeSituations[id] ?? family?.[1] ?? null;
}

function repliesOf(card: LibraryCard): readonly ReplyVariant[] {
  return "replyVariants" in card ? card.replyVariants : [];
}

type VoicedLines = ReturnType<typeof linesOf>;

function linesOf(card: LibraryCard) {
  return "slug" in card ? card.sentences : card.lines;
}

function nativeLines(
  { male, female }: VoicedLines,
  recorded: VoicedLines | undefined,
): readonly NativeLine[] {
  const his = male && {
    ...shownLine(male),
    voices: [{ voice: "male", clip: recorded?.male?.clip?.url ?? null }] as const,
  };
  const hers = female && {
    ...shownLine(female),
    voices: [{ voice: "female", clip: recorded?.female?.clip?.url ?? null }] as const,
  };
  if (his !== undefined && hers !== undefined && saysTheSameText(his, hers)) {
    return [{ ...his, voices: [...his.voices, ...hers.voices] }];
  }
  return [his, hers].filter((line) => line !== undefined);
}

function saysTheSameText(one: ShownLine, other: ShownLine): boolean {
  return one.thai === other.thai && JSON.stringify(one.words) === JSON.stringify(other.words);
}
