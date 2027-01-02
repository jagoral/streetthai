import * as z from "zod/mini";
import { dishOrders } from "./data/dish-orders.ts";
import { nearLineIds } from "./data/near-lines.ts";
import {
  answerMeanings,
  dayAnswerIds,
  dishAnswerIds,
  type DayPicture,
} from "./data/true-answers.ts";
import type { IndexedPack } from "./library-index.ts";
import type { LibraryLists, TopicSummary, WordSetSummary } from "./loader.ts";
import { nearestTo, placeOfDifference, type PlaceOfDifference } from "./near-lines.ts";
import { spokenLinesOf, type PackLine, type SpokenLine } from "./pack-lines.ts";
import {
  clipSchema,
  reviewStatuses,
  voices,
  wordLineSchema,
  type PhraseAccess,
  type StudioPack,
  type Voice,
} from "./schema.ts";

/**
 * Who may hear a line outside a talk: everybody, somebody with the Thailand Pass, or nobody yet. Nobody yet is `core`
 * for a Core Word and `talk` for a line that was recorded only for the talks.
 */
export type TalkLineAccess = PhraseAccess | (typeof accessInNoList)[keyof typeof accessInNoList];

export interface TalkLine {
  readonly id: string;
  readonly meaning: string;
  readonly voice: Voice;
  readonly access: TalkLineAccess;
  readonly spoken: SpokenLine;
}

/** A line that somebody could mix up with another one when they only hear it. */
export interface NearLine extends TalkLine {
  readonly differsAt: PlaceOfDifference;
}

/** The recorded lines that talks are made of. Their clips are not loaded: each line has the URL of its own. */
export interface TalkLines {
  /**
   * The line in a voice, and of several ids the first one that can be played. It is `undefined` when none can: nobody
   * recorded it in that voice, it is gone, or its pack did not load. It throws for an id that no talk names and that
   * `loadTalkLines` did not get, because nobody looked for that line.
   */
  find(this: void, ids: string | readonly string[], voice: Voice): TalkLine | undefined;
  /** Whether `find` takes this id. For any other one call `loadTalkLines` again. */
  has(this: void, id: string): boolean;
  /**
   * Lines for the check by ear, the best ones first, in the same voice and about as long. Those of the lines that the
   * Learner says in a talk are chosen one by one, and none means the same. For any other line a rule picks them, which
   * keeps the phrases apart but can offer a reply in other words. It throws for the same id as `find`.
   */
  nearLines(this: void, id: string, voice: Voice): readonly NearLine[];
  /** What the Learner can truly say about a small picture of their day, the best first. */
  dayAnswers(this: void, picture: DayPicture, voice: Voice): readonly TalkLine[];
  /** What the Learner can say after "What did you have?" for a dish of Food, by its slug, the usual order first. */
  dishAnswers(this: void, slug: string, voice: Voice): readonly TalkLine[];
}

export interface StoredTalkLines {
  readonly lines: readonly PackLine[];
  readonly notPublished: readonly string[];
  readonly otherIdsByPack: Readonly<Record<string, readonly string[]>>;
}

export interface TalkLineSource {
  readonly openPacks: readonly IndexedPack[];
  readonly topics: readonly TopicSummary[];
  readonly wordSets: readonly WordSetSummary[];
  readonly shows: (line: PackLine) => boolean;
  readonly loadPack: (id: string) => Promise<StudioPack>;
  readonly loadLists: () => Promise<LibraryLists>;
}

export function openTalkLines(
  input: unknown,
  source: TalkLineSource,
): (ids: readonly string[]) => Promise<TalkLines> {
  const stored = storedLines(input);
  const inFile = new Set([...stored.lines.map(({ id }) => id), ...stored.notPublished]);
  return async (ids) => {
    const others = ids.filter((id) => !inFile.has(id));
    const packIds = await holdersOf(others, stored, source);
    const packs = await Promise.allSettled(packIds.map(source.loadPack));
    const loaded = packs.flatMap((pack) =>
      pack.status === "fulfilled"
        ? spokenLinesOf(pack.value).filter(({ id }) => others.includes(id))
        : [],
    );
    return talkLinesFrom(stored.lines, loaded, new Set([...inFile, ...ids]), source);
  };
}

const read = new WeakMap<object, StoredTalkLines>();

/** Every catalog gets the same file, and the server makes a catalog for each request. */
function storedLines(input: unknown): StoredTalkLines {
  const before = typeof input === "object" && input !== null ? read.get(input) : undefined;
  if (before !== undefined) return before;
  const stored = storedTalkLinesSchema.parse(input);
  if (typeof input === "object" && input !== null) read.set(input, stored);
  return stored;
}

const storedTalkLinesSchema = z.strictObject({
  lines: z.array(
    z.strictObject({
      id: z.string(),
      packId: z.string(),
      status: z.enum(reviewStatuses),
      meaning: z.string(),
      lines: z.partialRecord(z.enum(voices), z.safeExtend(wordLineSchema, { clip: clipSchema })),
    }),
  ),
  notPublished: z.array(z.string()),
  otherIdsByPack: z.record(z.string(), z.array(z.string())),
});

const accessInNoList = { "core-words": "core", "talk-only-lines": "talk" } as const;

const accessOfPack: ReadonlyMap<string, TalkLineAccess> = new Map(Object.entries(accessInNoList));

const wordSetOfHobbies = "free-time-activities";

function talkLinesFrom(
  stored: readonly PackLine[],
  loaded: readonly PackLine[],
  knownIds: ReadonlySet<string>,
  source: TalkLineSource,
): TalkLines {
  const isOpen = (line: PackLine) =>
    source.shows(line) && source.openPacks.some(({ id }) => id === line.packId);
  const open = new Map([...stored, ...loaded].filter(isOpen).map((line) => [line.id, line]));

  const accessByHolder = new Map<string, TalkLineAccess>();

  function accessOf(line: PackLine): TalkLineAccess {
    const holderId = holderOf(line);
    const before = accessByHolder.get(holderId);
    if (before !== undefined) return before;
    const access = accessIn(holderId, source);
    accessByHolder.set(holderId, access);
    return access;
  }

  function spokenIn(voice: Voice, id: string, meaning?: string): readonly TalkLine[] {
    const line = open.get(id);
    const spoken = line?.lines[voice];
    if (line === undefined || spoken === undefined) return [];
    return [{ id, meaning: meaning ?? line.meaning, voice, access: accessOf(line), spoken }];
  }

  const nearByLine = new Map<string, readonly NearLine[]>();

  /** The planner of a talk asks for the near lines of the same line many times, and each answer looks at all lines. */
  function nearLinesOf(id: string, voice: Voice): readonly NearLine[] {
    const line = find(id, voice);
    if (line === undefined) return [];
    const key = `${voice} ${id}`;
    const before = nearByLine.get(key);
    if (before !== undefined) return before;
    const near =
      chosenNearLines.get(id)?.flatMap((other) => spokenIn(voice, other)) ??
      nearestTo(
        line,
        stored.flatMap((other) => spokenIn(voice, other.id)),
      );
    const now = near.map((other) => ({ ...other, differsAt: placeOfDifference(line, other) }));
    nearByLine.set(key, now);
    return now;
  }

  function find(ids: string | readonly string[], voice: Voice): TalkLine | undefined {
    const wanted = [ids].flat();
    const unnamed = wanted.find((id) => !knownIds.has(id));
    if (unnamed !== undefined) throw new UnnamedLineError(unnamed);
    return wanted.flatMap((id) => spokenIn(voice, id))[0];
  }

  const answers = (ids: readonly string[], voice: Voice) =>
    ids.flatMap((id) => spokenIn(voice, id, meaningAsAnswer.get(id)));

  return {
    find,
    has: (id) => knownIds.has(id),
    nearLines: nearLinesOf,
    dayAnswers: (picture, voice) => answers(dayAnswerIds[picture], voice),
    dishAnswers: (slug, voice) =>
      answers(
        [...(dishOrders[slug]?.orders ?? []).map(({ id }) => id), ...(dishAnswerIds[slug] ?? [])],
        voice,
      ),
  };
}

const chosenNearLines: ReadonlyMap<string, readonly string[]> = new Map(
  Object.entries(nearLineIds),
);

const meaningAsAnswer: ReadonlyMap<string, string> = new Map(Object.entries(answerMeanings));

class UnnamedLineError extends Error {
  constructor(id: string) {
    super(`loadTalkLines did not get the id ${id}, so it did not look for that line.`);
    this.name = "UnnamedLineError";
  }
}

function holderOf({ id, packId }: PackLine): string {
  return !accessOfPack.has(packId) && id.startsWith("hobby-") ? wordSetOfHobbies : packId;
}

function accessIn(
  holderId: string,
  { openPacks, topics, wordSets }: TalkLineSource,
): TalkLineAccess {
  const ownLabel = accessOfPack.get(holderId);
  if (ownLabel !== undefined) return ownLabel;
  const holder = [...topics, ...wordSets].find((one) => one.id === holderId);
  if (holder !== undefined) return holder.access;
  return hasNoTopicOrWordSet(openPacks.find((pack) => pack.id === holderId)) ? "free" : "pass";
}

function hasNoTopicOrWordSet(pack: IndexedPack | undefined): boolean {
  return pack !== undefined && pack.topic === undefined && pack.wordSet === undefined;
}

async function holdersOf(
  ids: readonly string[],
  { otherIdsByPack }: StoredTalkLines,
  { openPacks, loadLists }: TalkLineSource,
): Promise<readonly string[]> {
  const cards = ids.map((id) => id.replace(/#\d+$/, ""));
  const holds = (held: readonly string[]) => cards.some((card) => held.includes(card));
  const idsOf = ({ id, phrases, words }: IndexedPack) => [
    ...[...phrases, ...words].map((card) => card.id),
    ...(otherIdsByPack[id] ?? []),
  ];
  const known = openPacks.map((pack) => ({ id: pack.id, held: idsOf(pack) }));
  const holders = known.filter(({ held }) => holds(held)).map(({ id }) => id);
  if (cards.every((card) => known.some(({ held }) => held.includes(card)))) return holders;
  const lists = await loadLists().catch(() => undefined);
  const wordSets = (lists?.wordSets ?? []).filter(({ words }) => holds(words.map(({ id }) => id)));
  return [...new Set([...holders, ...wordSets.map(({ id }) => id)])];
}
