import {
  conversationCountries,
  conversationPhrases,
  conversationTopic,
  moreConversationCountries,
  type ContentCatalog,
  type LoadedTopic,
  type PhraseSummary,
  type TopicPhrase,
} from "@streetthai/content";
import { useHydrated, useRouteContext, useRouter, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { conversationKey } from "./conversation-store.ts";

/**
 * The library for a Learner who named a country in the first conversation: the card "I'm from the UK." says
 * theirs, such as "I'm from Canada.", in every list and on its page. It keeps its id, so its address, its
 * place and its bookmark stay. Its tip, which is about the UK, gives way to the note of the Countries.
 * Without a country, or for one without its own line, the library stays as it is.
 */
export function contentWithCountry(
  shown: ContentCatalog,
  country: string | undefined,
): ContentCatalog {
  const { library: content, country: now } = owns.get(shown) ?? {
    library: shown,
    country: undefined,
  };
  const countrySet = content.wordSets.find(({ phrase }) => phrase.id === exampleCountry);
  const word = countrySet?.words.find(({ id }) => id === country?.replace(/^from-/u, "word-"));
  if (country === undefined || word === undefined) return content;
  if (country === exampleCountry || !countries.has(country)) return content;
  if (country === now) return shown;

  const meaning = `I'm from ${word.meaning}.`;
  const own = (phrase: PhraseSummary) =>
    phrase.id === exampleCountry ? { ...phrase, meaning } : phrase;
  const topics = content.topics.map((topic) =>
    topic.id === conversationTopic
      ? {
          ...topic,
          scenes: topic.scenes.map((scene) => ({ ...scene, phrases: scene.phrases.map(own) })),
        }
      : topic,
  );
  let opened: OpenedTopic | undefined;

  async function loadTopic(id: string): Promise<LoadedTopic | undefined> {
    const from = await content.loadTopic(id);
    if (from === undefined || id !== conversationTopic) return from;
    if (opened?.from !== from) opened = { from, own: withCountry(from) };
    return opened.own;
  }

  function withCountry(topic: LoadedTopic): LoadedTopic {
    const line = topic.words.find(({ id }) => id === country);
    return {
      ...topic,
      summary: topics.find(({ id }) => id === topic.summary.id) ?? topic.summary,
      phrases: topic.phrases.map((card): TopicPhrase => {
        if (card.id !== exampleCountry || line === undefined) return card;
        const { male, female } = line.lines;
        return {
          ...card,
          meaning: line.meaning,
          tip: countrySet?.note ?? card.tip,
          lines: {
            male: { ...male, particle: male.particle ?? card.lines.male.particle },
            female: { ...female, particle: female.particle ?? card.lines.female.particle },
          },
        };
      }),
    };
  }

  const cardOf = (topic: LoadedTopic | undefined) =>
    topic?.phrases.find(({ id }) => id === exampleCountry);

  const withOwn: ContentCatalog = {
    ...content,
    topics,
    phrases: content.phrases.map(own),
    wordSets: content.wordSets.map((set) =>
      set.phrase.id === exampleCountry
        ? { ...set, phrase: own(set.phrase), saidWordId: word.id }
        : set,
    ),
    loadTopic,
    getPhrase: async (id) =>
      id === exampleCountry ? cardOf(await loadTopic(conversationTopic)) : content.getPhrase(id),
    peekPhrase: (id) => (id === exampleCountry ? cardOf(opened?.own) : content.peekPhrase(id)),
  };
  owns.set(withOwn, { library: content, country });
  return withOwn;
}

/**
 * Shows the Learner's own country, once this device has taken over the page and again after they chose another.
 * The page itself comes with the example, because no server knows the choice.
 */
export function useOwnCountry(): void {
  const router = useRouter();
  const { content, conversationStore } = useRouteContext({ from: "__root__" });
  const path = useRouterState({ select: ({ location }) => location.pathname });
  useEffect(() => {
    const next = contentWithCountry(content, conversationStore.read().country);
    if (next === content) return;
    const { context } = router.options;
    router.update({ ...router.options, context: { ...context, content: next } });
    void router.invalidate();
  }, [content, conversationStore, path, router]);
}

interface OwnLibrary {
  readonly library: ContentCatalog;
  readonly country: string;
}

/** The Topic as it was loaded, and with the country of the Learner. */
interface OpenedTopic {
  readonly from: LoadedTopic;
  readonly own: LoadedTopic;
}

/**
 * What stands under the title of the example for a Learner whose country has no line of its own, or `undefined` for
 * everybody else and on every other card. The name of the country that they wrote stays out of it: the app makes no
 * Thai for it.
 */
export function useCountryHint(): (id: string) => string | undefined {
  const { content, conversationStore } = useRouteContext({ from: "__root__" });
  const isHydrated = useHydrated();
  if (!isHydrated) return () => undefined;
  const { country } = conversationStore.read();
  const hasNoLine =
    country !== undefined &&
    country !== exampleCountry &&
    !owns.has(content) &&
    contentWithCountry(content, country) === content;
  return (id) => (hasNoLine && id === exampleCountry ? countryHint : undefined);
}

/** Shows what `countryMark` hid, once the open card says the country of the Learner, or when its page goes. */
export function useCountryMark(card: Pick<TopicPhrase, "id" | "meaning">): void {
  const { content, conversationStore } = useRouteContext({ from: "__root__" });
  useEffect(() => {
    const { phrases } = contentWithCountry(content, conversationStore.read().country);
    if (phrases.some(({ id, meaning }) => id === card.id && meaning === card.meaning)) dropMark();
  }, [card, content, conversationStore]);
  useEffect(() => dropMark, []);
}

/**
 * Marks the page of the example before it is painted when the Learner named another country. What will change stays
 * hidden, in its place, until `useCountryMark` finds it right: on a slow line the UK would stand there for long.
 */
export const countryMark = `try{if(/"country":"from-(?!uk")/.test(localStorage.getItem(${JSON.stringify(conversationKey)})))document.documentElement.dataset.country=""}catch(e){}`;

const countryHint = "Say your own country in place of the UK.";

function dropMark(): void {
  delete document.documentElement.dataset["country"];
}

/** The library behind each one with a country, so that another choice starts from it. */
const owns = new WeakMap<ContentCatalog, OwnLibrary>();

const { exampleCountry } = conversationPhrases;

const countries: ReadonlySet<string> = new Set([
  ...conversationCountries,
  ...moreConversationCountries,
]);
