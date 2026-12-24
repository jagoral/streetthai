import type { ContentCatalog, TopicSummary } from "@streetthai/content";
import type { AccessStore } from "../../billing/access-store.ts";
import type { Clock } from "../../billing/clock.ts";
import { CARDS_TIMEOUT_MS } from "../phrases/phrase-cards.ts";
import type { RowCard } from "../phrases/phrase-row.tsx";

export interface TopicCardsSource {
  readonly content: ContentCatalog;
  readonly access: Pick<AccessStore, "read">;
  readonly clock: Pick<Clock, "sleep">;
}

/**
 * The cards that the page of a Topic starts with: all of a free Topic, and none of a paid one, which only
 * the browser may show. When the app already knows that the Learner has the Pass, the pack is loaded
 * first, so the page is whole when a Learner who goes back is put in their place.
 */
export async function loadTopicCards(
  { content, access, clock }: TopicCardsSource,
  topic: TopicSummary,
): Promise<readonly RowCard[]> {
  if (topic.access === "free") {
    return loadRowCards(content, phraseIds(topic));
  }
  if (access.read()?.hasPaidAccess === true) {
    await Promise.race([
      Promise.allSettled([content.loadTopic(topic.id)]),
      clock.sleep(CARDS_TIMEOUT_MS),
    ]);
  }
  return [];
}

/** The part of the cards that rows show, so that a page carries no more. */
export async function loadRowCards(
  content: ContentCatalog,
  ids: readonly string[],
): Promise<readonly RowCard[]> {
  const cards = await Promise.all(ids.map((id) => content.getPhrase(id)));
  return cards
    .filter((card) => card !== undefined)
    .map(({ id, meaning, lines }) => ({ id, meaning, lines }));
}

export function phraseIds({ scenes }: TopicSummary): readonly string[] {
  return scenes.flatMap(({ phrases }) => phrases.map(({ id }) => id));
}
