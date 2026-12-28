import type { NextPhrase } from "../topics/next-phrase.ts";

/** What the page of the old phrases, and their place on Home, is called. */
export const earlierTitle = "Phrases from earlier days";

/** The step of the first old phrases of a day, or of as many as are left of them. */
export function repeatText(count: number): string {
  return count === 1 ? "Repeat one phrase" : `Repeat ${count} phrases`;
}

/** The offer of the other old phrases once the day is done, and their step once the Learner takes it up. */
export function moreText(count: number): string {
  return count === 1 ? "Repeat one more phrase" : `Repeat ${count} more phrases`;
}

/** What the way out of those at the end of the day is called. */
export const finishName = "Finish";

/** The way to the new phrases, after the old ones. */
export const newPhrasesName = "New phrases";

/** The same way while some of the old ones are left. On a phone only its first word has room. */
export const skipName = "Skip to new phrases";

/** What the way out of the old phrases is called. Somebody who has done every phrase has no new ones. */
export function nameOfNext(next: Pick<NextPhrase, "isRepeat"> | undefined): string {
  return next?.isRepeat === false ? newPhrasesName : "Go on";
}
