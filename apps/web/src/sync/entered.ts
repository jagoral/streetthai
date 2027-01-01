import { parseChoices } from "../features/conversation/choices.parse.ts";
import { conversationKey } from "../features/conversation/conversation-store.ts";
import { joinLines, keptLines, lineChecksKey } from "../features/daily-talk/kept-lines.ts";
import { stallVisitKey } from "../features/stall/stall-visits.ts";
import { foodMemoryKey } from "../features/food/food-text.ts";
import type { AreaStorage } from "../lib/area.ts";

/** Whether somebody entered a name, a country or a work in the area with this prefix. It never travels. */
export function isNamedIn(all: Pick<AreaStorage, "getItem">, prefix: string): boolean {
  try {
    const { name, country, ownCountry, occupation } = parseChoices(
      all.getItem(prefix + conversationKey),
    );
    return [name, country, ownCountry, occupation].some((one) => (one ?? "") !== "");
  } catch {
    return false;
  }
}

/**
 * Whether something that never travels comes along from one area to another, because nothing of its kind is there yet.
 * Without `to` it is there already, and only becomes theirs.
 */
export function comesAlong(all: Pick<AreaStorage, "getItem">, from: string, to?: string): boolean {
  return [isNamedIn, hasTalkedIn].some(
    (isIn) => isIn(all, from) && (to === undefined || !isIn(all, to)),
  );
}

/** Copies what never travels, where nothing of its kind is there yet. */
export function copyEntered(all: AreaStorage, from: string, to: string): void {
  for (const key of [conversationKey, stallVisitKey, foodMemoryKey]) {
    const value = all.getItem(from + key);
    if (value !== null && all.getItem(to + key) === null) all.setItem(to + key, value);
  }
}

/** Adds the checks that were made there. Some of a country or a work never travel, so no record brings them along. */
export function copyChecks(all: AreaStorage, from: string, to: string): void {
  const value = all.getItem(from + lineChecksKey);
  if (value === null) return;
  const lines = joinLines(keptLines(all.getItem(to + lineChecksKey)), keptLines(value));
  all.setItem(to + lineChecksKey, JSON.stringify([...lines]));
}

/** Whether somebody talked at the drinks stall there. It never travels either. */
export function hasTalkedIn(all: Pick<AreaStorage, "getItem">, prefix: string): boolean {
  return all.getItem(prefix + stallVisitKey) !== null;
}
