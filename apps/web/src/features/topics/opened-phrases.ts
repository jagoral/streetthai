import { currentPhraseId, type TopicSummary } from "@streetthai/content";
import type { Places } from "./places.ts";
import { countWords, phrasesIn } from "./topic-words.ts";

/** How far the Learner is in one Topic. */
export interface TopicProgress {
  /** How many of its phrases are done. */
  readonly done: number;
  readonly isFinished: boolean;
}

/**
 * The phrases that are done, by the ids that they have now: the Learner heard them, went on from them with Next
 * or Done, or built them. One that was only opened is still new.
 */
export function doneIds(places: Places): ReadonlySet<string> {
  const built = places.built?.map((id) => currentPhraseId(id)) ?? [];
  return new Set([...metIds(places), ...built]);
}

/** The phrases that are done and not only built. */
export function metIds({ opened, unheard = [] }: Places): ReadonlySet<string> {
  const isNew = new Set(unheard.map((id) => currentPhraseId(id)));
  return new Set(opened.map((id) => currentPhraseId(id)).filter((id) => !isNew.has(id)));
}

/** How many phrases of a Topic are done. A Topic is finished once all of them are. */
export function progressIn({ scenes }: TopicSummary, places: Places): TopicProgress {
  const known = doneIds(places);
  const phrases = scenes.flatMap((scene) => scene.phrases);
  const done = phrases.filter(({ id }) => known.has(id)).length;
  return { done, isFinished: done > 0 && done === phrases.length };
}

/** Whether some phrases of a Topic are done and some are not. Its row then says both numbers in one place. */
export function isBegun({ done, isFinished }: TopicProgress): boolean {
  return done > 0 && !isFinished;
}

/** "16 phrases", and "11 of 16 phrases so far" once the Learner has begun the Topic. */
export function doneWords(topic: TopicSummary, progress: TopicProgress): string {
  return isBegun(progress)
    ? `${progress.done} of ${phrasesIn(topic)} phrases so far`
    : countWords(topic);
}

/** What a screen reader says for the row of an open Topic, such as "16 phrases, 11 so far". */
export function rowWords(topic: TopicSummary, { done, isFinished }: TopicProgress): string {
  if (done === 0) return countWords(topic);
  return `${countWords(topic)}, ${isFinished ? "finished" : `${done} so far`}`;
}
