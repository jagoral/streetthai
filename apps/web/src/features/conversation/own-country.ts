import {
  conversationCountries,
  conversationPhrases,
  conversationTopic,
  moreConversationCountries,
  type ContentCatalog,
  type LibraryLists,
  type WholeWordSet,
  type WordSetSummary,
} from "@streetthai/content";
import { withOwnCards } from "./own-card.ts";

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
  const meaning = country === undefined ? undefined : content.wordMeaning(country);
  if (country === undefined || meaning === undefined) return content;
  if (country === exampleCountry || !knownCountries.has(country)) return content;
  if (country === now) return shown;

  const own = withOwnCards(
    content,
    conversationTopic,
    new Map([
      [
        exampleCountry,
        {
          meaning,
          async change(card, topic) {
            const line = topic.words.find(({ id }) => id === country);
            if (line === undefined) return card;
            const { male, female } = line.lines;
            const { wordSets } = await content.loadLists();
            const countries = wordSets.find(({ phrase }) => phrase.id === exampleCountry);
            return {
              ...card,
              meaning: line.meaning,
              tip: countries?.note ?? card.tip,
              lines: {
                male: { ...male, particle: male.particle ?? card.lines.male.particle },
                female: { ...female, particle: female.particle ?? card.lines.female.particle },
              },
            };
          },
        },
      ],
    ]),
  );
  const ownPhrase = <Set extends WordSetSummary>(set: Set): Set =>
    set.phrase.id === exampleCountry ? { ...set, phrase: { ...set.phrase, meaning } } : set;
  const ownLists = listsWith(ownPhrase, country.replace(/^from-/u, "word-"));
  const withOwn: ContentCatalog = {
    ...own,
    wordSets: content.wordSets.map(ownPhrase),
    loadLists: async () => ownLists(await content.loadLists()),
    peekLists: () => {
      const lists = content.peekLists();
      return lists && ownLists(lists);
    },
  };
  owns.set(withOwn, { library: content, country });
  return withOwn;
}

/**
 * Whether the country that the Learner named has no line of its own in `content`. The name that they wrote stays
 * out of the card: the app makes no Thai for it.
 */
export function hasNoCountryLine(content: ContentCatalog, country: string | undefined): boolean {
  return (
    country !== undefined &&
    country !== exampleCountry &&
    !owns.has(content) &&
    contentWithCountry(content, country) === content
  );
}

/** The lists with the word of the own country at the end of the Countries, the same ones each time. */
function listsWith(
  ownPhrase: (set: WholeWordSet) => WholeWordSet,
  wordId: string,
): (lists: LibraryLists) => LibraryLists {
  const made = new WeakMap<LibraryLists, LibraryLists>();
  return (lists) => {
    const wordSets = lists.wordSets.map((set) => {
      const isSaid = set.phrase.id === exampleCountry && set.words.some(({ id }) => id === wordId);
      return isSaid ? { ...ownPhrase(set), saidWordId: wordId } : ownPhrase(set);
    });
    const own = made.get(lists) ?? { ...lists, wordSets };
    made.set(lists, own);
    return own;
  };
}

interface OwnLibrary {
  readonly library: ContentCatalog;
  readonly country: string;
}

/** The library behind each one with a country, so that another choice starts from it. */
const owns = new WeakMap<ContentCatalog, OwnLibrary>();

const { exampleCountry } = conversationPhrases;

const knownCountries: ReadonlySet<string> = new Set([
  ...conversationCountries,
  ...moreConversationCountries,
]);
