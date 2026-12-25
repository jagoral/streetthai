import type { ContentCatalog, TopicPhrase } from "@streetthai/content";
import { nextOnHome } from "../topics/next-phrase.ts";
import { noPlaces } from "../topics/places.ts";

/** What Home needs beyond the summaries of the Topics. */
export interface HomeContent {
  /** The card of the phrase a first visit starts with, which is in the page's HTML. */
  readonly first: TopicPhrase | undefined;
}

export async function loadHomeContent(catalog: ContentCatalog): Promise<HomeContent> {
  const start = nextOnHome(catalog.topics, noPlaces, false);
  return { first: start && (await catalog.getPhrase(start.phrase.id)) };
}
