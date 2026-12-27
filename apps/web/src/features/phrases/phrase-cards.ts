import type { ContentCatalog, TopicPhrase } from "@streetthai/content";

/**
 * How long a list waits for its cards before it shows rows without strokes. A short wait would show plain
 * rows that grow a moment later, under the Learner's finger.
 */
export const CARDS_TIMEOUT_MS = 5_000;

/** The card that Settings shows both polite words with: one that everybody meets early, or the first of this build. */
export async function loadSampleCard(content: ContentCatalog): Promise<TopicPhrase | undefined> {
  const [first] = content.phrases;
  return (
    (await content.getPhrase("thank-you")) ??
    (first === undefined ? undefined : await content.getPhrase(first.id))
  );
}
