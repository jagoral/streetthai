import { currentPhraseId } from "@streetthai/content";
import { noteFacts, type DeviceRecord, type HeldEntry } from "@streetthai/progress";
import { currentLineId } from "../features/daily-talk/line-ids.ts";

/**
 * The record as the app would have noted it if all phrases had had their ids of today. Without it, each phrase of the owner
 * that a release has renamed would look like something new that somebody else learned. The saved phrases keep their ids.
 * `listed` are the ids in the list of the phone, as they stand there.
 */
export function underTodaysIds(
  record: DeviceRecord,
  listed: ReadonlySet<string>,
  today: string,
): DeviceRecord {
  const entries = new Map<string, HeldEntry>();
  const inPlace = new Set<string>();
  let isRenamed = false;
  for (const entry of record.entries.values()) {
    const next = renamed(entry);
    if (next !== entry) isRenamed = true;
    const name = "id" in next ? `${next.kind}:${next.id}` : next.kind;
    const other = entries.get(name);
    const isListed = "id" in entry && listed.has(entry.id);
    if (other === undefined) entries.set(name, next);
    else if (isListed === inPlace.has(name) || next.kind !== "phrase")
      entries.set(name, joined(record, name, other, next, today));
    else entries.set(name, withMarks(isListed ? next : other, isListed ? other : next));
    if (isListed) inPlace.add(name);
  }
  return isRenamed ? { ...record, entries } : record;
}

function renamed(entry: HeldEntry): HeldEntry {
  if (entry.kind === "phrase" || entry.kind === "line") return withId(entry, currentPhraseId);
  if (entry.kind === "checks") return withId(entry, currentLineId);
  if (entry.kind === "choice") return withId(entry, choiceOfToday);
  return entry;
}

function withId<T extends Record<"id", string>>(entry: T, change: (id: string) => string): T {
  const id = change(entry.id);
  return id === entry.id ? entry : { ...entry, id };
}

/** The phrase stands behind the first colon, as in `misheard:hello:Hello`. */
function choiceOfToday(id: string): string {
  const [what = "", phrase, ...meaning] = id.split(":");
  return phrase === undefined ? id : [what, currentPhraseId(phrase), ...meaning].join(":");
}

/**
 * The list of the phone keeps the first place of two phrases that became one, so the earlier opening counts here too. When
 * only one of the two ids still stands there, because the phrase was opened again since, the opening of that one counts.
 */
function joined(
  record: DeviceRecord,
  name: string,
  one: HeldEntry,
  other: HeldEntry,
  today: string,
): HeldEntry {
  if (one.kind === "phrase" && other.kind === "phrase") {
    const first = one.turn <= other.turn ? one : other;
    return withMarks(first, first === one ? other : one);
  }
  if (one.kind === "choice" || other.kind === "choice")
    return one.kind === "choice" && one.value === "yes" ? one : other;
  const known = { ...record, entries: new Map([[name, one]]) };
  return noteFacts(known, [other], today).entries.get(name) ?? other;
}

function withMarks(first: HeldEntry, other: HeldEntry): HeldEntry {
  if (first.kind !== "phrase" || other.kind !== "phrase") return first;
  return {
    ...first,
    isHeard: first.isHeard || other.isHeard,
    isBuilt: first.isBuilt || other.isBuilt,
    isStarted: first.isStarted || other.isStarted,
  };
}
