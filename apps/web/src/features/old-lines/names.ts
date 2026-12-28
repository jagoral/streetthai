import type { NextPhrase } from "../topics/next-phrase.ts";

/** What the page of the old phrases, and their place on Home, is called. */
export const earlierTitle = "Phrases from earlier days";

/** The last step of a day, which leads through the other ones. The Learner may leave it at any time. */
export const moreText = "Repeat more phrases";

/** What the way out of those at the end of the day is called. */
export const finishName = "Finish";

/** What the way out of the old phrases is called. Somebody who has done every phrase has no new ones. */
export function nameOfNext(next: Pick<NextPhrase, "isRepeat"> | undefined): string {
  return next?.isRepeat === false ? "New phrases" : "Go on";
}
