import { currentPhraseId, type TopicSummary } from "@streetthai/content";
import type { Places } from "./places.ts";
import { countWords, phrasesIn } from "./topic-words.ts";

/** How far the Learner is in one Topic. */
export interface TopicProgress {
  readonly opened: number;
  readonly isFinished: boolean;
}

/** The phrases the Learner has opened, also at the end of a Build-up, by the ids that they have now. */
export function openedIds({ opened, built = [] }: Places): ReadonlySet<string> {
  return new Set([...opened, ...built].map((id) => currentPhraseId(id)));
}

/** How many phrases of a Topic the Learner has opened. A Topic is finished once all of them were. */
export function progressIn({ scenes }: TopicSummary, places: Places): TopicProgress {
  const known = openedIds(places);
  const phrases = scenes.flatMap((scene) => scene.phrases);
  const opened = phrases.filter(({ id }) => known.has(id)).length;
  return { opened, isFinished: opened > 0 && opened === phrases.length };
}

/** Whether some phrases of a Topic were opened and some were not. Its row then says both numbers in one place. */
export function isBegun({ opened, isFinished }: TopicProgress): boolean {
  return opened > 0 && !isFinished;
}

/** "16 phrases", and "11 of 16 phrases opened" once the Learner has begun the Topic. */
export function openedWords(topic: TopicSummary, progress: TopicProgress): string {
  return isBegun(progress)
    ? `${progress.opened} of ${phrasesIn(topic)} phrases opened`
    : countWords(topic);
}

/** What a screen reader says for the row of an open Topic, such as "16 phrases, 11 opened". */
export function rowWords(topic: TopicSummary, { opened, isFinished }: TopicProgress): string {
  if (opened === 0) return countWords(topic);
  return `${countWords(topic)}, ${isFinished ? "finished" : `${opened} opened`}`;
}
