import {
  phraseGate,
  type ContentCatalog,
  type PaidAccess,
  type PhraseSummary,
} from "@streetthai/content";
import { metIds } from "../topics/opened-phrases.ts";
import type { Places } from "../topics/places.ts";
import type { AnswerSource, AskedPhrase } from "./answer-questions.ts";
import { choiceCount } from "./choice-count.ts";

/**
 * The phrases the Learner met, in the order of the library. Everything else in this exercise asks here, so
 * only this function knows how a place is kept.
 */
export function metPhrases(
  places: Places,
  { phrases }: Pick<ContentCatalog, "phrases">,
): readonly PhraseSummary[] {
  const ids = metIds(places);
  return phrases.filter(({ id }) => ids.has(id));
}

/** Whether the library has enough phrases with an answer for one question. */
export function hasAnswers(phrases: readonly PhraseSummary[]): boolean {
  return phrases.filter(({ replies }) => replies > 0).length >= choiceCount;
}

export interface AnswerSourceOptions {
  readonly content: Pick<ContentCatalog, "topics" | "phrases" | "currentId" | "loadTopic">;
  readonly places: Places;
  /** `undefined` while the app does not know it. */
  readonly access: PaidAccess | undefined;
}

/** Whether a phrase that the Learner met waits for the access to be known. */
export function waitsForAccess({ content, places, access }: AnswerSourceOptions): boolean {
  return metPhrases(places, content).some((phrase) => phraseGate(phrase, access) === "unknown");
}

/** Loads the phrases to ask about: the ones the Learner met and may open, and the first ones of the library for the choices. */
export async function loadAnswerSource({
  content,
  places,
  access,
}: AnswerSourceOptions): Promise<Pick<AnswerSource, "met" | "starters">> {
  const met = new Set(
    metPhrases(places, content)
      .filter((phrase) => phraseGate(phrase, access) === "open")
      .map(({ id }) => id),
  );
  const starterIds = content.topics.slice(0, starterTopics).map(({ id }) => id);
  const topicIds = content.topics
    .filter(
      ({ id, scenes }) =>
        starterIds.includes(id) ||
        scenes.some(({ phrases }) => phrases.some((phrase) => met.has(phrase.id))),
    )
    .map(({ id }) => id);
  const topics = await Promise.all(topicIds.map((id) => content.loadTopic(id)));
  const cards: readonly AskedPhrase[] = topics.flatMap((topic) => topic?.phrases ?? []);
  return {
    met: cards.filter(({ id }) => met.has(id)),
    starters: cards.filter(({ topicId }) => starterIds.includes(topicId)),
  };
}

/** How many of the first Topics lend their answers as choices. They are the free ones. */
const starterTopics = 3;
