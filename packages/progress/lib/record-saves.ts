import type { HeldEntry } from "./parse/entries.ts";
import type { KnownSave, KnownSaveState } from "./saves.ts";

/** The part of the record of an area that says what it knows of the saves. */
export interface SavesRecord {
  readonly entries: ReadonlyMap<string, HeldEntry>;
  /** The ids of the saves that the Memory Bank of this area shows, or may still show after a removal elsewhere. */
  readonly shown: readonly string[];
}

/** The saves of a record. Whether the Memory Bank shows it and whether it is removed give the state of each. */
export function knownSaves({ entries, shown }: SavesRecord): readonly KnownSave[] {
  const isShown = new Set(shown);
  return [...entries.values()].flatMap((entry) => {
    if (entry.kind !== "save") return [];
    const { id, phraseId, savedAt, isRemoved } = entry;
    return { id, phraseId, savedAt, state: stateOf(isRemoved, isShown.has(id)) };
  });
}

/** The ids that the record keeps as `shown` for these saves. */
export function shownAmong(known: readonly KnownSave[]): readonly string[] {
  return known.filter(({ state }) => state === "shown" || state === "hiding").map(({ id }) => id);
}

function stateOf(isRemoved: boolean, isShown: boolean): KnownSaveState {
  if (isRemoved) return isShown ? "hiding" : "ended";
  return isShown ? "shown" : "arrived";
}
