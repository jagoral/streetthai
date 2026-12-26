import {
  conversationCountries,
  conversationPhrases,
  conversationTopic,
  moreConversationCountries,
  type ContentCatalog,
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
  const countrySet = content.wordSets.find(({ phrase }) => phrase.id === exampleCountry);
  const word = countrySet?.words.find(({ id }) => id === country?.replace(/^from-/u, "word-"));
  if (country === undefined || word === undefined) return content;
  if (country === exampleCountry || !countries.has(country)) return content;
  if (country === now) return shown;

  const meaning = `I'm from ${word.meaning}.`;
  const own = withOwnCards(
    content,
    conversationTopic,
    new Map([
      [
        exampleCountry,
        {
          meaning,
          change(card, topic) {
            const line = topic.words.find(({ id }) => id === country);
            if (line === undefined) return card;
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
          },
        },
      ],
    ]),
  );
  const withOwn: ContentCatalog = {
    ...own,
    wordSets: content.wordSets.map((set) =>
      set.phrase.id === exampleCountry
        ? { ...set, phrase: { ...set.phrase, meaning }, saidWordId: word.id }
        : set,
    ),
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

interface OwnLibrary {
  readonly library: ContentCatalog;
  readonly country: string;
}

/** The library behind each one with a country, so that another choice starts from it. */
const owns = new WeakMap<ContentCatalog, OwnLibrary>();

const { exampleCountry } = conversationPhrases;

const countries: ReadonlySet<string> = new Set([
  ...conversationCountries,
  ...moreConversationCountries,
]);
