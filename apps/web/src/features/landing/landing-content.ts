import type { ContentCatalog, PhraseSummary, TopicPhrase } from "@streetthai/content";

/** What the landing page shows: one real phrase, and how many phrases are free. */
export interface LandingContent {
  readonly phrase: TopicPhrase;
  readonly freePhrases: number;
  /** Whether Start opens the first conversation, and not Home. */
  readonly hasConversation: boolean;
}

export interface LandingPhrases {
  readonly first: PhraseSummary | undefined;
  readonly freePhrases: number;
}

/** `undefined` when no free phrase is there in both voices. */
export async function loadLandingContent(
  catalog: ContentCatalog,
): Promise<LandingContent | undefined> {
  const { first, freePhrases } = landingPhrases(catalog);
  const phrase = first && (await catalog.getPhrase(first.id));
  return phrase === undefined
    ? undefined
    : { phrase, freePhrases, hasConversation: catalog.hasFirstConversation };
}

/** The first phrase of "Greetings and small talk", or of the first free Topic until that one is there. */
export function landingPhrases({ topics }: Pick<ContentCatalog, "topics">): LandingPhrases {
  const free = topics
    .filter(({ access }) => access === "free")
    .map(({ id, scenes }) => ({ id, phrases: scenes.flatMap(({ phrases }) => phrases) }));
  const topic = free.find(({ id }) => id === greetings) ?? free[0];
  return {
    first: topic?.phrases[0],
    freePhrases: free.reduce((total, { phrases }) => total + phrases.length, 0),
  };
}

const greetings = "greetings";
