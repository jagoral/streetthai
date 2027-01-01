import {
  parseStudioPack,
  type PackTopic,
  type PackWordSet,
  type StudioPack,
  type VendorLine,
  type Voice,
  voices,
  type PackWord,
} from "@streetthai/content";
import { cardsOf, libraryItems, refusedCards, type LibraryItem } from "./library-item.ts";
import type { Library } from "./library.ts";
import type { LibraryCard } from "./map-lines.ts";
import type { Topic } from "./parse/manifest.ts";
import { withReplyMeanings } from "./reply-meanings.ts";
import { spotCheckOf } from "./spot-check.ts";
import { textHash } from "./text-hash.ts";

/** Thrown when a published card has no item in the manifest, so nobody knows its Topic. */
export class LostCardError extends Error {
  constructor(id: string) {
    super(`${id} is published and has no item in the manifest. Ids are permanent: mark it cut.`);
    this.name = "LostCardError";
  }
}

/**
 * The published packs as the manifest and the owner's decisions have them now. It moves each card to its
 * Topic with its clips and leaves held ones as Learners have them. A cut card goes, but one with a
 * replacement stays until Learners have the replacement, or until that is cut too. A card whose Thai the
 * native speaker refused goes at once. Replies get their checked Word Meanings, and prices the words of
 * their approved text. A phrase whose approved text sounds the same gets its new Word Meanings, tip and
 * English, and so does a word. It writes no text and records nothing, so a new
 * label, story or place needs no audio. A Topic without a published card has no pack.
 */
export function refreshedPacks(library: Library): readonly StudioPack[] {
  const texts = new Map(libraryItems(library).map((item) => [item.id, item]));
  const cards = new Map(
    library.published
      .flatMap(cardsOf)
      .map(([id, card]) => [id, withNewEnglish(card, texts.get(id))] as const)
      .map(([id, card]) => [id, withReplyMeanings(card, library.replyMeanings)] as const),
  );
  const items = library.manifest.topics.flatMap((topic) => topic.items);
  const inManifest = new Set(items.map(({ id }) => id));
  for (const id of cards.keys()) if (!inManifest.has(id)) throw new LostCardError(id);
  const waiting = new Set(waitingCuts(library).map(({ id }) => id));
  for (const { id } of items) {
    if (library.decisions[id]?.decision === "cut" && !waiting.has(id)) cards.delete(id);
  }
  for (const id of refusedCards(library)) cards.delete(id);
  return library.manifest.topics.flatMap((topic) => {
    const pack = refreshedPack(topic, { library, cards });
    return pack === undefined ? [] : [pack];
  });
}

/** The cut phrases that Learners keep for now, each with the replacement it waits for. */
export function waitingCuts({ manifest, published, decisions }: Library): readonly WaitingCut[] {
  const cards = new Map(published.flatMap(cardsOf));
  const isCut = (id: string) => decisions[id]?.decision === "cut";
  return manifest.topics
    .flatMap(({ items }) => items)
    .flatMap((item) => {
      const waitsFor = item.kind === "phrase" ? item.replacedBy : undefined;
      if (waitsFor === undefined || cards.has(waitsFor) || isCut(waitsFor)) return [];
      return isCut(item.id) && cards.has(item.id) ? [{ id: item.id, waitsFor }] : [];
    });
}

/**
 * What a Topic says about itself in a pack that holds only the phrases in `held`. It names a fuller version
 * only when the simple phrase, which may be in another Topic, is in `known`.
 */
export function packTopic(
  { title, about }: Topic,
  held: ReadonlySet<string>,
  known: ReadonlySet<string> | ReadonlyMap<string, unknown>,
): PackTopic | undefined {
  if (about === undefined) return undefined;
  const scenes = about.scenes
    .map((scene) => ({ ...scene, phrases: scene.phrases.filter((id) => held.has(id)) }))
    .filter(({ phrases }) => phrases.length > 0);
  const [first] = scenes.flatMap(({ phrases }) => phrases);
  if (first === undefined) return undefined;
  const bestKnown = held.has(about.bestKnown) ? about.bestKnown : first;
  const { fullerVersions = {}, goodToKnow = {}, cues = {}, ...rest } = about;
  const pairs = Object.entries(fullerVersions).filter(
    ([fuller, simple]) => held.has(fuller) && known.has(simple),
  );
  const notes = Object.entries(goodToKnow).filter(([id]) => held.has(id));
  const moments = Object.entries(cues).filter(([id]) => held.has(id));
  return {
    title,
    ...rest,
    scenes,
    bestKnown,
    ...(pairs.length === 0 ? {} : { fullerVersions: Object.fromEntries(pairs) }),
    ...(notes.length === 0 ? {} : { goodToKnow: Object.fromEntries(notes) }),
    ...(moments.length === 0 ? {} : { cues: Object.fromEntries(moments) }),
  };
}

/** The part of its pack a card belongs in. A published word that the map makes a phrase stays a word until the phrase is recorded. */
export function kindInPack({ kind }: Topic["items"][number], card: LibraryCard): string {
  return kind === "phrase" && isWord(card) ? "word" : kind;
}

/** What a Word Set says about itself in its pack. */
export function packWordSet({ title, wordSet }: Topic): PackWordSet | undefined {
  return wordSet === undefined ? undefined : { title, ...wordSet };
}

/** One line for each phrase that becomes free or needs the Thailand Pass, for whoever runs the command. */
export function accessChanges(
  before: readonly StudioPack[],
  after: readonly StudioPack[],
): readonly string[] {
  const was = accessIn(before);
  return [...accessIn(after)]
    .filter(([id, access]) => was.has(id) && was.get(id) !== access)
    .map(([id, access]) => `${id} was ${was.get(id)} and is ${access} now.`);
}

function accessIn(packs: readonly StudioPack[]): ReadonlyMap<string, string> {
  return new Map(
    packs.flatMap(({ topic, phrases }) =>
      topic === undefined ? [] : phrases.map(({ id }) => [id, topic.access] as const),
    ),
  );
}

interface WaitingCut {
  readonly id: string;
  readonly waitsFor: string;
}

/** A dish with the part of the menu, the description and the note the manifest has now, which need no new clip. */
function described(card: LibraryCard, item: Topic["items"][number]): LibraryCard {
  if (item.kind !== "dish" || !("slug" in card)) return card;
  const { note: _before, ...dish } = card;
  const { dishKind: kind, description, note } = item;
  return { ...dish, kind, description, ...(note === undefined ? {} : { note }) };
}

function withNewEnglish(card: LibraryCard, item: LibraryItem | undefined): LibraryCard {
  return withWordEnglish(withPriceWords(withNewWords(card, item), item), item);
}

/** A word with the English of its approved text, when it has the same voices and they sound the same syllable for syllable. */
function withWordEnglish(card: LibraryCard, item: LibraryItem | undefined): LibraryCard {
  const text = item?.card;
  if (!isWord(card) || text === undefined || !isWord(text)) return card;
  if (item?.state !== "approved" && item?.ai?.verdict !== "approve") return card;
  if (!voices.every((voice) => soundsSame(card.lines[voice], text.lines[voice]))) return card;
  const lines = voices.flatMap((voice) => {
    const [written, clip] = [text.lines[voice], card.lines[voice]?.clip];
    return written === undefined ? [] : [[voice, clip ? { ...written, clip } : written] as const];
  });
  return { ...text, status: card.status, lines: Object.fromEntries(lines) };
}

function isWord(card: LibraryCard): card is PackWord {
  return "lines" in card && !("replyVariants" in card) && !("amount" in card);
}

/**
 * A price with the words and Word Meanings of its approved text, when that sounds the same syllable for
 * syllable. Its clips and their times then fit as they are.
 */
function withPriceWords(card: LibraryCard, item: LibraryItem | undefined): LibraryCard {
  const text = item?.card;
  if (!("amount" in card) || text === undefined || !("amount" in text)) return card;
  if (item?.state !== "approved" && item?.ai?.verdict !== "approve") return card;
  const lines = voices.flatMap((voice) => {
    const [line, written] = [card.lines[voice], text.lines[voice]];
    if (line === undefined || written === undefined || !soundsSame(line, written)) return [];
    const { syllables, wordMeanings } = written;
    return [[voice, { ...line, syllables, wordMeanings }] as const];
  });
  if (lines.length !== Object.keys(card.lines).length) return card;
  return { ...card, lines: Object.fromEntries(lines) };
}

/**
 * A phrase with the English of its approved text, when its line and every reply sound the same syllable
 * for syllable. Its clips then fit as they are.
 */
function withNewWords(card: LibraryCard, item: LibraryItem | undefined): LibraryCard {
  const text = item?.card;
  if (!("replyVariants" in card) || text === undefined || !("replyVariants" in text)) return card;
  if (item?.state !== "approved" && item?.ai?.verdict !== "approve") return card;
  const written = [text, ...text.replyVariants].map(({ lines }) => lines);
  const spoken = [card, ...card.replyVariants].map(({ lines }) => lines);
  const isSameSound =
    written.length === spoken.length &&
    written.every((lines, place) =>
      voices.every((voice) => {
        const line = spoken[place]?.[voice];
        return line !== undefined && soundsSame(line, lines[voice]);
      }),
    );
  if (!isSameSound) return card;
  const { firstRow, status, lines } = card;
  return {
    ...text,
    status,
    ...(firstRow === undefined ? {} : { firstRow }),
    lines: withClips(text.lines, lines),
    replyVariants: text.replyVariants.map((reply, place) => ({
      ...reply,
      lines: withClips(reply.lines, card.replyVariants[place]?.lines ?? reply.lines),
    })),
  };
}

function withClips<Line extends VendorLine>(
  written: Readonly<Record<Voice, Line>>,
  spoken: Readonly<Record<Voice, VendorLine>>,
): Record<Voice, Line> {
  const withClip = (voice: Voice): Line => {
    const { clip } = spoken[voice];
    return clip === undefined ? written[voice] : { ...written[voice], clip };
  };
  return { male: withClip("male"), female: withClip("female") };
}

function soundsSame(line: VendorLine | undefined, other: VendorLine | undefined): boolean {
  return (line && soundsOf(line)) === (other && soundsOf(other));
}

function soundsOf({ thai, syllables }: VendorLine): string {
  return JSON.stringify([thai, syllables.map(({ soundSpelling, tone }) => [soundSpelling, tone])]);
}

interface Published {
  readonly library: Library;
  /** Every published card that nobody cut. */
  readonly cards: ReadonlyMap<string, LibraryCard>;
}

function refreshedPack(topic: Topic, { library, cards }: Published): StudioPack | undefined {
  const { decisions, aiApprovals, published } = library;
  const own = topic.items.flatMap((item) => {
    const card = cards.get(item.id);
    if (card === undefined) return [];
    return [{ id: item.id, kind: kindInPack(item, card), card: described(card, item) }];
  });
  if (own.length === 0) return undefined;
  const ofKind = (wanted: string) =>
    own.filter(({ kind }) => kind === wanted).map(({ card }) => card);
  const held = new Set(own.map(({ id }) => id));
  const phrases = new Set(own.flatMap(({ kind, id }) => (kind === "phrase" ? [id] : [])));
  const sources = published.filter((pack) => cardsOf(pack).some(([id]) => held.has(id)));
  const buildUps = published.flatMap((pack) => pack.buildUps);
  const isWhole = topic.items.every(({ id }) => {
    const { decision, textHash: byOwner } = decisions[id] ?? {};
    if (decision === "hold" || decision === "cut") return true;
    const card = cards.get(id);
    const byAi = aiApprovals[id]?.verdict === "approve" ? aiApprovals[id].textHash : undefined;
    const approved = decision === "approve" ? byOwner : byAi;
    return card !== undefined && (approved === undefined || textHash(card) === approved);
  });
  const pack = parseStudioPack({
    id: topic.id,
    automatedChecksPassed: sources.every(({ automatedChecksPassed }) => automatedChecksPassed),
    spotCheck: null,
    isWhole: isWhole || published.some(({ id, isWhole: was }) => id === topic.id && was),
    topic: packTopic(topic, phrases, cards),
    wordSet: packWordSet(topic),
    phrases: ofKind("phrase"),
    prices: ofKind("price"),
    dishes: ofKind("dish"),
    words: ofKind("word"),
    buildUps: topic.buildUps.filter(
      ({ id, steps }) =>
        buildUps.some((buildUp) => buildUp.id === id) &&
        steps.every((step) => cards.has("word" in step ? step.word : step.phrase)),
    ),
  });
  return { ...pack, spotCheck: spotCheckOf(pack, library) };
}
