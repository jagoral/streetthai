import type { BuildUpSummary, TopicSummary } from "@streetthai/content";

/** How many phrases a Topic has. */
export function phrasesIn({ scenes }: Pick<TopicSummary, "scenes">): number {
  return scenes.reduce((total, { phrases }) => total + phrases.length, 0);
}

/** "20 phrases" */
export function countWords(topic: Pick<TopicSummary, "scenes">): string {
  const count = phrasesIn(topic);
  return `${count} ${count === 1 ? "phrase" : "phrases"}`;
}

/** What a locked Topic says at its top. */
export function lockedWords(topic: TopicSummary): string {
  return `${countWords(topic)} with the Thailand Pass`;
}

/** What Phrases is for, under its name. */
export const phrasesPurpose = "Look up a phrase or a word.";

export const seePass = "See the Thailand Pass";

/** The name under which `StageMemory.lastOpen` keeps the open Topic. */
export const topicsList = "topics";

/** The name of the list of phrases of one Topic, for its scroll, its last row and the way back to it. */
export function phrasesOf(topicId: string): string {
  return `topic/${topicId}`;
}

/** Where a row of a Build-up leads: to its first step, or to the Thailand Pass page when it is locked. */
export function buildUpLink({ id, topicId }: BuildUpSummary, locked: boolean) {
  return locked
    ? ({ to: "/plans", search: { topic: topicId } } as const)
    : ({ to: "/phrases/build/$id", params: { id } } as const);
}

/** The name of a Build-up's row in a list that also has phrases. */
export function buildUpKey({ id }: Pick<BuildUpSummary, "id">): string {
  return `build/${id}`;
}

/** What the rows of a Build-up are called, such as “Build a sentence with “can””. */
export function buildUpName({ meaning }: Pick<BuildUpSummary, "meaning">): string {
  return `Build a sentence with “${meaning}”`;
}
