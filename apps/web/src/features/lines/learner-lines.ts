import { currentPhraseId, type ContentCatalog } from "@streetthai/content";
import { placeFinder } from "@streetthai/content/phrase-places";
import type { SettingStorage } from "../../lib/device-switch.ts";
import { createLineMemory, type AskedLine } from "../daily-talk/line-memory.ts";
import type { LocalDay, MetDaysStore } from "../old-lines/met-days.ts";
import { doneIds } from "../topics/opened-phrases.ts";
import type { PlaceStore } from "../topics/places.ts";
import { createLately } from "./lately.ts";

/** The sets of lines that Today, My days and Phrases go by. */
export interface LearnerLines {
  /** A talk has asked for it at least once, whatever came of it. */
  readonly byTalk: ReadonlySet<string>;
  /** Those, and the ones that the Learner learned in the Topics or in the first conversation. */
  readonly taught: ReadonlySet<string>;
  /**
   * Passed on two different days or more, or learned in the Topics or in the first conversation. "Learned 42" counts
   * these. The one that was used last comes first.
   */
  readonly learned: readonly string[];
  /** The taught ones that a talk asked for, or that were played or shown, in the last 14 days. The newest comes first. */
  readonly lately: readonly string[];
}

/**
 * What the talks know of one line. `new`: none of them has it yet, so that "Learn it next" can bring it. `returns`: a talk
 * brings it back by itself. `said`: the Learner has said it from memory in a talk.
 */
export type LineStanding = "new" | "returns" | "said";

export interface LearnerLinesStore {
  /** The same object until something has changed. */
  read(): LearnerLines;
  standingOf(id: string): LineStanding;
  /** Call it when a line was played or shown outside a talk. It changes `lately` and the order of `learned`. */
  note(id: string): void;
  /** Looks again, as after a talk or when another tab has written. */
  refresh(): void;
  subscribe(listener: () => void): () => void;
}

export interface LearnerLinesSource {
  readonly openStorage: () => SettingStorage;
  readonly metDays: Pick<MetDaysStore, "read" | "today" | "daysAway">;
  readonly places: Pick<PlaceStore, "read">;
  readonly content: Pick<ContentCatalog, "phrases" | "wordMeaning">;
}

export function createLearnerLines({
  openStorage,
  metDays,
  places,
  content,
}: LearnerLinesSource): LearnerLinesStore {
  const memory = createLineMemory(openStorage, metDays);
  const lately = createLately(openStorage, metDays.today);
  const placeOf = placeFinder({ phrases: content.phrases, wordSets: [] });
  const isThere = (id: string) =>
    placeOf(id) !== undefined || content.wordMeaning(id) !== undefined;
  const listeners = new Set<() => void>();
  let lines: LearnerLines | undefined;

  const look = () =>
    linesOf({
      asked: memory
        .read()
        .asked()
        .filter(({ id }) => isThere(id)),
      inTopics: learnedInTopics(places, metDays, isThere),
      used: lately.read(),
      today: metDays.today(),
    });

  function refresh() {
    const next = look();
    if (lines !== undefined && isSame(lines, next)) return;
    const isFirst = lines === undefined;
    lines = next;
    if (!isFirst) for (const listener of listeners) listener();
  }

  const read = () => (lines ??= look());

  return {
    read,
    refresh,
    standingOf(id) {
      const known = memory.read();
      if (known.asked().some((line) => line.id === id && line.passedOn > 0)) return "said";
      return known.knownLine(id).isNew ? "new" : "returns";
    },
    note(id) {
      if (!read().taught.has(id)) return;
      lately.note(id);
      refresh();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

interface LinesKnown {
  readonly asked: readonly AskedLine[];
  /** With the last day on which a line was met, if anybody kept it. */
  readonly inTopics: ReadonlyMap<string, LocalDay | undefined>;
  readonly used: readonly (readonly [id: string, day: LocalDay])[];
  readonly today: LocalDay;
}

function linesOf({ asked, inTopics, used, today }: LinesKnown): LearnerLines {
  const byTalk = new Set(asked.map(({ id }) => id));
  const taught = new Set([...byTalk, ...inTopics.keys()]);
  const places = new Map(used.map(([id], place) => [id, place]));
  const days = new Map<string, LocalDay>();
  for (const [id, day] of [
    ...used,
    ...asked.map((line) => [line.id, line.last] as const),
    ...[...inTopics].flatMap(([met, last]) => (last === undefined ? [] : [[met, last] as const])),
  ]) {
    if (day > (days.get(id) ?? "")) days.set(id, day);
  }
  const placeOf = (id: string) => places.get(id) ?? Infinity;
  const inOrder = [...taught].toSorted(
    (one, other) =>
      compare(days.get(other) ?? "", days.get(one) ?? "") || compare(placeOf(one), placeOf(other)),
  );
  const learned = new Set([
    ...asked.filter(({ passedOn }) => passedOn >= 2).map(({ id }) => id),
    ...inTopics.keys(),
  ]);
  return {
    byTalk,
    taught,
    learned: inOrder.filter((id) => learned.has(id)),
    lately: inOrder.filter((id) => daysAgo(days.get(id), today) < latelyDays),
  };
}

function learnedInTopics(
  places: Pick<PlaceStore, "read">,
  metDays: Pick<MetDaysStore, "read">,
  isThere: (id: string) => boolean,
): LinesKnown["inTopics"] {
  const met = new Map([...metDays.read()].map(([id, { last }]) => [currentPhraseId(id), last]));
  const ids = [...new Set([...doneIds(places.read()), ...met.keys()])].filter(isThere);
  return new Map(ids.map((id) => [id, met.get(id)]));
}

function isSame(one: LearnerLines, other: LearnerLines): boolean {
  return (
    one.byTalk.size === other.byTalk.size &&
    one.taught.size === other.taught.size &&
    one.learned.join() === other.learned.join() &&
    one.lately.join() === other.lately.join() &&
    [...one.byTalk].every((id) => other.byTalk.has(id)) &&
    [...one.taught].every((id) => other.taught.has(id))
  );
}

function daysAgo(day: LocalDay | undefined, today: LocalDay): number {
  return day === undefined ? Infinity : (Date.parse(today) - Date.parse(day)) / dayLength;
}

function compare<Value extends string | number>(one: Value, other: Value): number {
  if (one === other) return 0;
  return one < other ? -1 : 1;
}

const latelyDays = 14;
const dayLength = 86_400_000;
