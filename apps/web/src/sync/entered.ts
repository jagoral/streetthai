import { parseChoices } from "../features/conversation/choices.parse.ts";
import { conversationKey } from "../features/conversation/conversation-store.ts";
import { joinLines, keptLines, lineChecksKey } from "../features/daily-talk/kept-lines.ts";
import { stallVisitKey } from "../features/stall/stall-visits.ts";
import { foodMemoryKey } from "../features/food/food-text.ts";
import { talkRecordKey } from "../features/talk-page/talk-record-key.ts";
import type { UnclaimedProgress } from "../features/account/claim-sheet.tsx";
import type { AreaStorage } from "../lib/area.ts";
import { copyDays, hasDaysIn } from "./days-of-areas.ts";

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

/** What the app asks about when nothing else is there than what never travels. */
export const onlyAboutThem: UnclaimedProgress = {
  opened: 0,
  saved: 0,
  phrases: [],
  isOnlyAboutThem: true,
};

/**
 * Whether something that never travels comes along from one area to another: a name or a talk because nothing of its kind
 * is there yet, and each day that is not there. Without `to` it is there already, and only becomes theirs.
 */
export function comesAlong(all: AreaStorage, from: string, to?: string): boolean {
  if (hasDaysIn(all, from, to)) return true;
  return [isNamedIn, hasTalkedIn].some(
    (isIn) => isIn(all, from) && (to === undefined || !isIn(all, to)),
  );
}

/** Copies what never travels: the days, and the rest where nothing of its kind is there yet. */
export function copyEntered(all: AreaStorage, from: string, to: string): void {
  copyDays(all, from, to);
  for (const key of [conversationKey, stallVisitKey, talkRecordKey, foodMemoryKey]) {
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

/** Whether somebody talked at the drinks stall or on the street there. What they chose and told never travels either. */
export function hasTalkedIn(all: Pick<AreaStorage, "getItem">, prefix: string): boolean {
  return [stallVisitKey, talkRecordKey].some((key) => all.getItem(prefix + key) !== null);
}
