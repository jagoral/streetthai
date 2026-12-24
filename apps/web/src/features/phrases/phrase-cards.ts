import type { ContentCatalog, TopicPhrase } from "@streetthai/content";
import type { AccessStore } from "../../billing/access-store.ts";
import type { Clock } from "../../billing/clock.ts";

/**
 * How long the Phrases tab waits for its cards before it shows rows without strokes. A short wait would
 * show plain rows that grow a moment later, under the Learner's finger.
 */
export const CARDS_TIMEOUT_MS = 5_000;

export interface PhrasesTabSource {
  readonly content: ContentCatalog;
  readonly access: Pick<AccessStore, "read">;
  readonly clock: Pick<Clock, "sleep">;
}

/**
 * The free cards of the Phrases tab. When the app already knows that the Learner has the Pass, its packs
 * are loaded first, so the list is whole when the browser puts a Learner who goes back in their place.
 */
export async function loadPhrasesTab({
  content,
  access,
  clock,
}: PhrasesTabSource): Promise<readonly TopicPhrase[]> {
  if (access.read()?.hasPaidAccess === true) {
    const packs = content.topics.map(({ id }) => content.loadTopic(id));
    await Promise.race([Promise.allSettled(packs), clock.sleep(CARDS_TIMEOUT_MS)]);
  }
  return loadFreeCards(content);
}

/** The cards everybody may open, in the order of the list. */
export async function loadFreeCards(content: ContentCatalog): Promise<readonly TopicPhrase[]> {
  const free = content.phrases.filter(({ access }) => access === "free");
  const cards = await Promise.all(free.map(({ id }) => content.getPhrase(id)));
  return cards.filter((card) => card !== undefined);
}

/** The card a Settings screen speaks with, or the first one when this build has no phrase `id`. */
export async function loadSampleCard(
  content: ContentCatalog,
  id: string,
): Promise<TopicPhrase | undefined> {
  const [first] = content.phrases;
  return (
    (await content.getPhrase(id)) ??
    (first === undefined ? undefined : await content.getPhrase(first.id))
  );
}
