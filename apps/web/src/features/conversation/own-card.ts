import type { ContentCatalog, LoadedTopic, PhraseSummary, TopicPhrase } from "@streetthai/content";

/** A card that says what the Learner said about themselves. */
export interface OwnCard {
  /** What it means in every list, when that changes too. */
  readonly meaning?: string;
  readonly change: (card: TopicPhrase, topic: LoadedTopic) => TopicPhrase | Promise<TopicPhrase>;
}

/** The library with some cards of one Topic changed, by their ids, in every list and on their pages. */
export function withOwnCards(
  content: ContentCatalog,
  topicId: string,
  cards: ReadonlyMap<string, OwnCard>,
): ContentCatalog {
  const own = (phrase: PhraseSummary) => {
    const meaning = cards.get(phrase.id)?.meaning;
    return meaning === undefined ? phrase : { ...phrase, meaning };
  };
  const topics = content.topics.map((topic) =>
    topic.id === topicId
      ? {
          ...topic,
          scenes: topic.scenes.map((scene) => ({ ...scene, phrases: scene.phrases.map(own) })),
        }
      : topic,
  );
  let opened: OpenedTopic | undefined;
  let opening: OpeningTopic | undefined;

  async function loadTopic(id: string): Promise<LoadedTopic | undefined> {
    const from = await content.loadTopic(id);
    if (from === undefined || id !== topicId) return from;
    if (opening?.from !== from) opening = { from, own: withCards(from) };
    const { own: coming } = opening;
    try {
      const topic = await coming;
      if (opened?.from !== from) opened = { from, own: topic };
      return topic;
    } catch (error) {
      if (opening.own === coming) opening = undefined;
      throw error;
    }
  }

  async function withCards(topic: LoadedTopic): Promise<LoadedTopic> {
    return {
      ...topic,
      summary: topics.find(({ id }) => id === topicId) ?? topic.summary,
      phrases: await Promise.all(
        topic.phrases.map((card) => cards.get(card.id)?.change(card, topic) ?? card),
      ),
    };
  }

  return {
    ...content,
    topics,
    phrases: content.phrases.map(own),
    loadTopic,
    getPhrase: async (id) =>
      cards.has(id) ? cardIn(await loadTopic(topicId), id) : content.getPhrase(id),
    peekPhrase: (id) => (cards.has(id) ? cardIn(opened?.own, id) : content.peekPhrase(id)),
  };
}

function cardIn(topic: LoadedTopic | undefined, id: string): TopicPhrase | undefined {
  return topic?.phrases.find((card) => card.id === id);
}

/** The Topic as it was loaded, and with the cards of the Learner. */
interface OpenedTopic {
  readonly from: LoadedTopic;
  readonly own: LoadedTopic;
}

/** The same while the cards of the Learner are still being made, so that two requests make them once. */
interface OpeningTopic {
  readonly from: LoadedTopic;
  readonly own: Promise<LoadedTopic>;
}
