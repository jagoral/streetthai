import { currentPhraseId, phraseGate } from "@streetthai/content";
import type { SavedPhrase } from "@streetthai/db";
import type { ListAccess } from "../../billing/last-access.ts";
import type { PhraseListItem } from "../phrases/phrase-rows.ts";

/** A saved phrase as Saved lists it. */
export interface SavedRow extends PhraseListItem {
  /** What the device stored for it: more than one when a retired phrase and its replacement were saved. */
  readonly stored: readonly SavedPhrase[];
}

/**
 * The rows of Saved in the order of `saved`. A retired phrase shows as its replacement, once. A phrase
 * that this version of the app does not know is left out, and stays stored.
 */
export function savedRows(
  saved: readonly SavedPhrase[],
  items: readonly PhraseListItem[],
  currentId: (id: string) => string = currentPhraseId,
): readonly SavedRow[] {
  const known = new Map(items.map((item) => [item.id, item]));
  const rows = new Map<string, SavedRow>();
  for (const phrase of saved) {
    const item = known.get(currentId(phrase.id));
    if (item === undefined) continue;
    const { id, meaning, access } = item;
    const stored = [...(rows.get(id)?.stored ?? []), phrase];
    rows.set(id, { id, meaning, access, stored });
  }
  return [...rows.values()];
}

/**
 * The phrase that a desktop opens with Saved: the last saved one that the Learner may open, or the last saved one
 * of all when every one is locked. `undefined` while the app does not know whether it is open.
 */
export function rowToOpen(
  rows: readonly SavedRow[],
  access: ListAccess | undefined,
): SavedRow | undefined {
  const row = rows.find((one) => phraseGate(one, access) !== "locked") ?? rows[0];
  return row && phraseGate(row, access) === "unknown" ? undefined : row;
}

/**
 * The phrases beside the open one on a phone. A locked phrase is passed over, and one whose access the
 * app does not know yet ends the walk. From a phrase that is not in the list, the first row is next.
 */
export function openRowBeside(
  rows: readonly SavedRow[],
  id: string,
  step: 1 | -1,
  access: ListAccess | undefined,
): SavedRow | undefined {
  const at = rows.findIndex((row) => row.id === id);
  if (at < 0 && step < 0) return undefined;
  for (let index = at + step; index >= 0; index += step) {
    const row = rows[index];
    if (row === undefined) return undefined;
    const gate = phraseGate(row, access);
    if (gate !== "locked") return gate === "open" ? row : undefined;
  }
  return undefined;
}
