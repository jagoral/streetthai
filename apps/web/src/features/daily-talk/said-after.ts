import type { SpokenLine } from "@streetthai/content";

/** What the tap after a line tells. */
export type SayEvent =
  /** The Learner said the line. `ms` is how long the page was open before. */
  | { readonly type: "said"; readonly ms: number }
  /** The tap came before anybody could have said it. The talk goes on all the same, and nobody is told off. */
  | { readonly type: "unsaid" };

/** What a tap means that comes `ms` after the page opened: the line was said, or there was no time for it. */
export function saidAfter(ms: number, line: SpokenLine): SayEvent {
  return ms < timeToSay(line) ? { type: "unsaid" } : { type: "said", ms };
}

/** How long a line takes to say, in ms: as long as its recording. */
export function timeToSay({ syllables, clip }: SpokenLine): number {
  const seconds = clip?.timing?.length;
  return seconds === undefined ? syllables.length * typicalSyllable : Math.round(seconds * 1000);
}

const typicalSyllable = 350;
