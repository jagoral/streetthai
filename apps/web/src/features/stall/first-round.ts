import type { StallTalk } from "@streetthai/content";

/**
 * The round that a talk begins with, so that no Learner knows its price before. The first line is the same in
 * every round, so the page from the server fits whatever the device picks.
 */
export function roundFrom(random: () => number, { prices }: Pick<StallTalk, "prices">): number {
  return Math.floor(random() * prices.length);
}
