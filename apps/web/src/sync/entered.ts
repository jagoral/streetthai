import { parseChoices } from "../features/conversation/choices.parse.ts";
import { conversationKey } from "../features/conversation/conversation-store.ts";
import { stallVisitKey } from "../features/stall/stall-visits.ts";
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

/** Whether somebody talked at the drinks stall there. It never travels either. */
export function hasTalkedIn(all: Pick<AreaStorage, "getItem">, prefix: string): boolean {
  return all.getItem(prefix + stallVisitKey) !== null;
}
