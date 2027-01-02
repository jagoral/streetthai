import { offeredFreeDays, PASS_PRICE } from "../paywall/offer.ts";
import type { LineShow } from "./line-show.parse.ts";

/** What the page is called, also in the way back to it. */
export const phrasesName = "Phrases";
export const yourLines = "Your lines";

/** What the chips are called. */
export const showNames: Readonly<Record<LineShow, string>> = {
  lately: "Lately",
  saved: "Saved",
  learned: "Learned",
};

/** The lines for somebody who has none of their own yet. */
export const dayOneLines = ["not-spicy", "how-much", "say-that-again"];

/** With fewer taught lines the page shows `dayOneLines`. */
export const fewestLines = 3;

/** What the Pass costs, over what it opens. `freeDays` are those that the account has left, or `null` without one. */
export function passPrice(freeDays: number | null): string {
  const offered = offeredFreeDays(freeDays);
  const trial = offered > 0 ? `, the first ${offered} days are free` : "";
  return `${PASS_PRICE} a month${trial}. Your daily talk is always free.`;
}

/** Names the first three sets and how many there are. */
export function setsInShort(titles: readonly string[]): string {
  const named = titles
    .slice(0, 3)
    .map((title) => title.toLowerCase())
    .join(", ");
  if (titles.length < 2) return named;
  return `${titles.length} sets: ${named}${titles.length > 3 ? ", …" : ""}`;
}
