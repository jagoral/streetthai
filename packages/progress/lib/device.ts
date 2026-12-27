import { joinEntry } from "./exchange.ts";
import type { Day } from "./met-lines.ts";
import {
  maxSentEntries,
  nameOf,
  type HeldEntry,
  type HeldProgress,
  type ProgressAnswer,
  type ProgressRequest,
  type SentEntry,
} from "./parse/entries.ts";
import { knownSaves, shownAmong, type SavesRecord } from "./record-saves.ts";
import { isSameEntry } from "./same.ts";
import {
  markShown,
  receiveSaves,
  settleSaves,
  toShow,
  type BankChanges,
  type BankPhrase,
} from "./saves.ts";

/** What one area of a browser knows of the progress of its owner, and what the account may not know yet. */
export interface DeviceRecord extends HeldProgress, SavesRecord {
  /** Random, given once. The account tells the areas apart by it. */
  readonly name: string;
  /** The number of the last choice that was made here. */
  readonly number: number;
  /** The version of the account that this area knows, or `null` before its first answer. */
  readonly version: number | null;
  /**
   * The names of the entries that no answer has confirmed, in the order in which they are sent. One that this
   * version cannot read stays here until a version that can has sent it.
   */
  readonly waiting: readonly string[];
}

/** What the server answered, as a device reads it. */
export interface DeviceAnswer
  extends HeldProgress, Pick<ProgressAnswer, "version" | "refused" | "isFull"> {
  /**
   * The names of the entries that the server could read, whether this device can or not. Only these can be taken:
   * beside an entry that the server itself cannot read it refuses everything.
   */
  readonly readByServer: ReadonlySet<string>;
}

/** A choice as the stores of the app hold it. */
export type ChoiceFact = Pick<
  Extract<SentEntry, Record<"kind", "choice">>,
  "kind" | "id" | "value"
>;

/** Something that is true on this device. */
export type DeviceFact = Exclude<SentEntry, Record<"kind", "choice">> | ChoiceFact;

/** The most text of entries in one request. The server takes 64 KB with everything around it. */
export const maxSentBytes = 60_000;

/** The record of an area that has noted nothing. */
export function newDeviceRecord(name: string): DeviceRecord {
  return {
    name,
    number: 0,
    version: null,
    entries: new Map(),
    others: new Map(),
    waiting: [],
    shown: [],
  };
}

/**
 * Notes what the stores hold. What the record knows already changes nothing, and what is missing in the stores
 * is not removed. Beside an entry that this version cannot read it notes nothing, but the name waits, so that
 * the area does not count as confirmed. Answers the same object when nothing is new.
 */
export function noteFacts(
  record: DeviceRecord,
  facts: readonly DeviceFact[],
  today: Day,
): DeviceRecord {
  const entries = new Map(record.entries);
  const waiting = new Set(record.waiting);
  let { number } = record;
  for (const fact of facts) {
    const name = nameOf(fact);
    if (record.others.has(name)) {
      waiting.add(name);
      continue;
    }
    const known = entries.get(name);
    let next: HeldEntry | undefined;
    if (fact.kind !== "choice") {
      next = joinEntry(known, fact, today);
    } else if (known?.kind !== "choice" || known.value !== fact.value) {
      number += 1;
      const version = known?.kind === "choice" ? known.version : 0;
      next = { ...fact, area: record.name, number, version };
    }
    if (next === undefined || (known !== undefined && isSameEntry(known, next))) continue;
    entries.set(name, next);
    waiting.add(name);
  }
  if (waiting.size === record.waiting.length && isSameMap(record.entries, entries)) return record;
  return { ...record, number, entries, waiting: [...waiting] };
}

/**
 * Notes what the Learner saved and removed in the Memory Bank. `settleSaves` says when to call it. A save that is
 * new here gets its id from `newId`.
 */
export function noteSaves(
  record: DeviceRecord,
  bank: readonly BankPhrase[],
  newId: () => string,
  today: Day,
): DeviceRecord {
  const known = settleSaves(knownSaves(record), bank, newId);
  const facts = known.map(({ state, ...save }): DeviceFact => ({
    kind: "save",
    ...save,
    isRemoved: state === "hiding" || state === "ended",
  }));
  return { ...noteFacts(record, facts, today), shown: shownAmong(known) };
}

/** What the Memory Bank must change after an answer. The record goes to the disk before the Memory Bank does. */
export function savesToShow(record: DeviceRecord, bank: readonly BankPhrase[]): BankChanges {
  return toShow(knownSaves(record), bank);
}

/** The record once the Memory Bank has made the changes of `savesToShow`. */
export function markSavesShown(record: DeviceRecord): DeviceRecord {
  return { ...record, shown: shownAmong(markShown(knownSaves(record))) };
}

/** The next request: as many of the waiting entries as fit. Without any, it only asks for what is new. */
export function nextRequest({ version, entries, waiting }: DeviceRecord): ProgressRequest {
  const sent: SentEntry[] = [];
  let bytes = 0;
  for (const name of waiting) {
    const entry = entries.get(name);
    if (entry === undefined) continue;
    const next = toSent(entry);
    bytes += bytesOf(JSON.stringify(next)) + 1;
    if (bytes > maxSentBytes || sent.length === maxSentEntries) break;
    sent.push(next);
  }
  return { since: version, entries: sent };
}

/**
 * Joins an answer. An entry stops waiting when the server has read and answered it, and it has not changed since it
 * was sent. One that the server refused goes to the end, so that it never holds up the others. `noteFacts` and
 * `noteSaves` go before it.
 */
export function receiveAnswer(
  record: DeviceRecord,
  sent: readonly SentEntry[],
  answer: DeviceAnswer,
  today: Day,
): DeviceRecord {
  const entries = new Map(record.entries);
  const others = new Map(record.others);
  const waiting = new Set(record.waiting);
  for (const entry of sent) {
    const name = nameOf(entry);
    const known = record.entries.get(name);
    if (!waiting.delete(name)) continue;
    const isTaken =
      answer.readByServer.has(name) && known !== undefined && isSameEntry(toSent(known), entry);
    if (!isTaken) waiting.add(name);
  }
  for (const [name, entry] of answer.entries) {
    if (others.has(name) && waiting.has(name)) continue;
    others.delete(name);
    const known = entries.get(name);
    if (entry.kind !== "choice") {
      entries.set(name, joinEntry(known, entry, today) ?? entry);
    } else if (known?.kind === "choice" && waiting.has(name)) {
      entries.set(name, { ...known, version: entry.version });
    } else {
      entries.set(name, entry);
    }
  }
  for (const [name, other] of answer.others) {
    if (waiting.has(name)) continue;
    entries.delete(name);
    others.set(name, other);
  }
  const answered = [...answer.entries.values()].flatMap((entry) =>
    entry.kind === "save" ? entry : [],
  );
  return {
    ...record,
    version: answer.version,
    entries,
    others,
    waiting: [...waiting],
    shown: shownAmong(receiveSaves(knownSaves(record), answered)),
  };
}

/** Whether the account holds everything that this record knows. */
export function isConfirmed({ version, waiting }: DeviceRecord): boolean {
  return version !== null && waiting.length === 0;
}

/** At most three bytes for a character that is not in ASCII. */
function bytesOf(text: string): number {
  return text.length + 2 * (text.match(/[\u0080-\uffff]/g)?.length ?? 0);
}

function toSent(entry: HeldEntry): SentEntry {
  if (entry.kind !== "choice") return entry;
  const { version, ...choice } = entry;
  return { ...choice, basedOn: version };
}

function isSameMap(
  one: ReadonlyMap<string, HeldEntry>,
  other: ReadonlyMap<string, HeldEntry>,
): boolean {
  return one.size === other.size && [...one].every(([name, entry]) => entry === other.get(name));
}
