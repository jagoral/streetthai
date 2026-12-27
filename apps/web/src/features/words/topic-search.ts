import type { SceneSummary, TopicSummary } from "@streetthai/content";
import { extraTopicWords } from "./extra-words.ts";
import { asksAboutFood, exact, smallWords, wordsOf, type Matching } from "./matching.ts";

/** What the search needs of a Topic. */
export type SearchedTopic = Pick<TopicSummary, "id" | "title" | "access" | "scenes">;

/** A Topic with a title that fits, or one of its Scenes with one. Both lead to the page of the Topic. */
export interface FoundTopic {
  readonly topic: SearchedTopic;
  /** The Scene, when only its title fits. */
  readonly scene?: SceneSummary;
}

export interface FoundTopics {
  readonly topics: readonly FoundTopic[];
  /** Whether the first one is exactly what was typed, so that it stands over everything else. */
  readonly topicsFirst: boolean;
}

/**
 * The Topics with a title that fits, exactly the text first and then the free ones. A Scene is found by whole
 * words or by the start of its title, and only when no title of a Topic fits or its own is exactly the text.
 * Small words alone, such as "what" or "the", find nothing here, because they stand in many titles. A question
 * about what is in the food finds no title either, because none is an answer to it.
 */
export function findTopics(
  topics: readonly SearchedTopic[],
  text: string,
  matchings: readonly (Matching | undefined)[],
): FoundTopics {
  if (asksAboutFood(text)) return nothing;
  const typed = wordsOf(text);
  const isSmall = typed.length === 1 && typed.every((word) => smallWords.has(word));
  for (const matching of matchings) {
    if (matching?.hasPhrases !== true) continue;
    const found = look(topics, matching, isSmall);
    if (found.length > 0) {
      return {
        topics: found,
        topicsFirst: found.slice(0, 1).some((one) => isExact(one, matching)),
      };
    }
  }
  return nothing;
}

function look(
  topics: readonly SearchedTopic[],
  matching: Matching,
  isSmall: boolean,
): readonly FoundTopic[] {
  const { fits, isNamed, rank } = matching;
  const named = topics
    .filter(({ title }) => !isSmall || rank(title) === exact)
    .filter(({ id, title }) => fits(title, extraTopicWords[id]))
    .map((topic): FoundTopic => ({ topic }));
  const scenes = topics
    .flatMap((topic) => topic.scenes.map((scene) => ({ topic, scene })))
    .filter(({ scene: { title } }) => {
      if (!fits(title)) return false;
      if (rank(title) === exact) return true;
      return !isSmall && named.length === 0 && (isNamed(title) || rank(title) === startOfTitle);
    });
  const order = (one: FoundTopic) =>
    Number(!isExact(one, matching)) * 100 +
    Number(one.scene !== undefined) * 50 +
    Number(one.topic.access !== "free") * 20 +
    rank(titleOf(one));
  return [...named, ...scenes].toSorted((one, other) => order(one) - order(other));
}

function isExact(found: FoundTopic, { rank }: Matching): boolean {
  return rank(titleOf(found)) === exact;
}

function titleOf({ topic, scene }: FoundTopic): string {
  return (scene ?? topic).title;
}

/** The rank of a title that begins with a part of a word that was typed. */
const startOfTitle = 4;

const nothing: FoundTopics = { topics: [], topicsFirst: false };
