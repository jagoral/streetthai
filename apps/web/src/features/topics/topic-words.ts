import type { TopicSummary } from "@streetthai/content";

/** How many phrases a Topic has. */
export function phrasesIn({ scenes }: TopicSummary): number {
  return scenes.reduce((total, { phrases }) => total + phrases.length, 0);
}

/** "20 phrases" */
export function countWords(topic: TopicSummary): string {
  const count = phrasesIn(topic);
  return `${count} ${count === 1 ? "phrase" : "phrases"}`;
}

/** What a locked Topic says at its top. */
export function lockedWords(topic: TopicSummary): string {
  return `${countWords(topic)} with the Thailand Pass`;
}

export const seePass = "See the Thailand Pass";

/** The name under which `StageMemory.lastOpen` keeps the open Topic. */
export const topicsList = "topics";

/** The name of the list of phrases of one Topic, for its scroll, its last row and the way back to it. */
export function phrasesOf(topicId: string): string {
  return `topic/${topicId}`;
}
