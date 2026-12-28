import type { DeviceRecord, HeldEntry } from "@streetthai/progress";
import type { UnclaimedProgress } from "../features/account/claim-sheet.tsx";

type Entries = DeviceRecord["entries"];

/**
 * What somebody learned since the record was kept. The offer of a day and the polite word are not learned: the app
 * makes the first by itself, and the second is a setting that everybody sees.
 */
export function newSince(kept: Entries | undefined, now: Entries): UnclaimedProgress | undefined {
  const opened = new Set<string>();
  const saved = new Set<string>();
  let isAnythingNew = false;
  let isAnythingRemoved = false;
  for (const [name, entry] of now) {
    if (!isLearned(entry) || isSame(entry, kept?.get(name))) continue;
    if (kept === undefined && entry.kind === "save" && entry.isRemoved) continue;
    isAnythingNew = true;
    if (entry.kind === "save" && entry.isRemoved) isAnythingRemoved = true;
    else if (entry.kind === "save") saved.add(entry.phraseId);
    else if (entry.kind === "phrase" || entry.kind === "line") opened.add(entry.id);
  }
  if (!isAnythingNew) return undefined;
  return {
    opened: opened.size,
    saved: saved.size,
    phrases: [...new Set([...saved, ...opened])],
    ...(isAnythingRemoved && { isAnythingRemoved }),
  };
}

/** Whether more is new now than somebody was shown. */
export function isMoreThan(shown: UnclaimedProgress, now: UnclaimedProgress | undefined): boolean {
  if (now === undefined) return false;
  return (
    now.phrases.some((id) => !shown.phrases.includes(id)) ||
    (now.isAnythingRemoved === true && shown.isAnythingRemoved !== true) ||
    (now.hasNameToo === true && shown.hasNameToo !== true)
  );
}

/**
 * What an area of nobody gets after a no: what is new, without what the record knew about the same phrase. What the
 * other person took away from the owner, such as a save, only goes.
 */
export function shareOfOthers(kept: Entries, now: Entries): Entries {
  return new Map(
    [...now].flatMap(([name, entry]): readonly (readonly [string, HeldEntry])[] => {
      const before = kept.get(name);
      if (!isLearned(entry) || isSame(entry, before)) return [];
      const share = without(entry, before);
      return share === undefined ? [] : [[name, share]];
    }),
  );
}

function without(entry: HeldEntry, before: HeldEntry | undefined): HeldEntry | undefined {
  if (entry.kind === "save") return entry.isRemoved ? undefined : entry;
  if (entry.kind === "choice") return entry.value === "no" ? undefined : entry;
  if (entry.kind === "phrase" && before?.kind === "phrase")
    return {
      ...entry,
      isHeard: entry.isHeard && !before.isHeard,
      isBuilt: entry.isBuilt && !before.isBuilt,
      isStarted: entry.isStarted && !before.isStarted,
    };
  if (entry.kind === "line" && before?.kind === "line") {
    const days = entry.days.filter((day) => !before.days.includes(day));
    return days.length === 0 ? undefined : { ...entry, days, before: [] };
  }
  return entry;
}

export function isLearned(entry: HeldEntry): boolean {
  return entry.kind !== "offer" && !(entry.kind === "choice" && entry.id === "polite-word");
}

function isSame(entry: HeldEntry, before: HeldEntry | undefined): boolean {
  return JSON.stringify(entry) === JSON.stringify(before);
}
