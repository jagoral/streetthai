import type { ContentCatalog, PhraseSummary, WordSetSummary } from "@streetthai/content";
import type { SetOrigin } from "../saved/list-search.ts";

/** The way from a phrase to the Word Set that helps with it. */
export interface PhraseWords {
  /** Why the Learner would open it. */
  readonly label: string;
  readonly set: WordSetSummary;
}

/** The phrase that Back leads to from a Word Set. */
export type PhraseBehind = Pick<PhraseSummary, "id" | "meaning">;

/**
 * The Word Set that the page of the phrase `id` leads to, or nothing when this build does not have it. A
 * phrase with a Fuller Version has that row alone.
 */
export function wordsOfPhrase(
  { wordSets, fullerVersion }: Pick<ContentCatalog, "wordSets" | "fullerVersion">,
  id: string,
): PhraseWords | undefined {
  const way = ways.find(({ phrase }) => phrase === id);
  const set = wordSets.find((one) => one.id === way?.set);
  if (way === undefined || set === undefined || fullerVersion(id) !== undefined) return undefined;
  return { label: way.label, set };
}

/** The phrase whose page opened the Word Set `id`, by the origin that its address names. */
export function phraseBehind(
  { phrases }: Pick<ContentCatalog, "phrases">,
  id: string,
  from: SetOrigin | undefined,
): PhraseBehind | undefined {
  if (from !== "phrase") return undefined;
  const way = ways.find(({ set }) => set === id);
  return phrases.find((phrase) => phrase.id === way?.phrase);
}

/** Whether the last row of the Word Set would open the phrase that the Learner came from. */
export function leadsInCircle(
  { id, phrase }: Pick<WordSetSummary, "id" | "phrase">,
  from: SetOrigin | undefined,
): boolean {
  return from === "phrase" && ways.some((way) => way.set === id && way.phrase === phrase.id);
}

const ways = [
  { phrase: "how-much", label: "To understand the price", set: "numbers" },
  { phrase: "from-uk", label: "Not from the UK?", set: "countries" },
  { phrase: "im-a-teacher", label: "Not a teacher?", set: "jobs" },
] as const;
