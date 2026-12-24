import type { ContentCatalog, TopicPhrase } from "@streetthai/content";

/** Every card of the catalog, in the order of its list. */
export async function allPhrases(catalog: ContentCatalog): Promise<readonly TopicPhrase[]> {
  const cards = await Promise.all(catalog.phrases.map(({ id }) => catalog.getPhrase(id)));
  return cards.filter((card) => card !== undefined);
}
