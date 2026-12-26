import {
  conversationTopic,
  moreConversationOccupations,
  type ContentCatalog,
  type SpokenLine,
  type TopicSummary,
} from "@streetthai/content";
import type { AccessStore } from "../../billing/access-store.ts";
import type { Clock } from "../../billing/clock.ts";
import type { RowCard } from "../phrases/phrase-row.tsx";

/** How long a paid Topic waits for its pack. Then it opens with its text alone, and its rows fill in. */
export const PACK_WAIT_MS = 300;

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
    const cards = await loadRowCards(content, phraseIds(topic));
    return topic.id === conversationTopic ? [...cards, ...(await loadJobs(content))] : cards;
  }
  if (access.read()?.hasPaidAccess === true) {
    await Promise.race([
      Promise.allSettled([content.loadTopic(topic.id)]),
      clock.sleep(PACK_WAIT_MS),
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
  return cards.filter((card) => card !== undefined).map(rowCard);
}

export function phraseIds({ scenes }: TopicSummary): readonly string[] {
  return scenes.flatMap(({ phrases }) => phrases.map(({ id }) => id));
}

/** The jobs behind "Another job", because the row of the first conversation shows the one that was chosen. */
async function loadJobs(content: ContentCatalog): Promise<readonly RowCard[]> {
  const { words = [] } = (await content.loadTopic(conversationTopic)) ?? {};
  const jobs: ReadonlySet<string> = new Set(moreConversationOccupations);
  return words.filter(({ id }) => jobs.has(id)).map(rowCard);
}

function rowCard({ id, meaning, lines }: RowCard): RowCard {
  return {
    id,
    meaning,
    lines: { male: spokenLine(lines.male), female: spokenLine(lines.female) },
  };
}

function spokenLine({ syllables, clip }: SpokenLine): SpokenLine {
  return clip === undefined ? { syllables } : { syllables, clip };
}
