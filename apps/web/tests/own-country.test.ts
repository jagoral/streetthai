import {
  conversationCountries,
  conversationTopic,
  createContentCatalog,
  moreConversationCountries,
  voices,
} from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { contentWithCountry } from "../src/features/conversation/own-country.ts";
import { countryLibrary } from "./own-country-library.ts";
import { wordsOfPhrase } from "../src/features/words/phrase-words.ts";

const library = createContentCatalog("user-testing", committedLibrary);
const lines = (await library.loadTopic(conversationTopic))?.words ?? [];
const countries = (await library.loadLists()).wordSets.find(({ id }) => id === "countries");
const recorded = [...conversationCountries, ...moreConversationCountries].filter((id) =>
  lines.some((line) => line.id === id),
);

test("every country with a recorded line takes the place of the UK, with its sound and its words", async () => {
  const example = await library.getPhrase("from-uk");
  for (const country of recorded) {
    const own = contentWithCountry(library, country);
    const line = lines.find(({ id }) => id === country);
    const card = await own.getPhrase("from-uk");
    expect(card).toMatchObject({ id: "from-uk", meaning: line?.meaning, lines: line?.lines });
    expect(card?.replyVariants).toEqual(example?.replyVariants);
    expect(card?.tip).toBe(countries?.note);
    for (const voice of voices) {
      const { clip, wordMeanings } = card?.lines[voice] ?? {};
      expect(clip?.url).toContain(country);
      expect(wordMeanings).toHaveLength(3);
    }
    expect(own.phrases.find(({ id }) => id === "from-uk")?.meaning).toBe(line?.meaning);
  }
});

test("the card says the line, the sound and the words of the country, and keeps its answers", async () => {
  const card = await contentWithCountry(countryLibrary, "from-canada").getPhrase("from-uk");
  expect(card).toMatchObject({ meaning: "I'm from Canada.", tip: "Say your country last." });
  expect(card?.lines.male.clip?.url).toMatch(/\?from-canada$/);
  expect(card?.lines.female.wordMeanings?.at(-1)).toBe("Canada");
  expect(card?.replyVariants.length).toBeGreaterThan(0);
});

test("the card is the same one wherever the app asks for it, and only it changes", async () => {
  const own = contentWithCountry(library, "from-canada");
  expect(own.peekPhrase("from-uk")).toBeUndefined();
  const card = await own.getPhrase("from-uk");
  const topic = await own.loadTopic(conversationTopic);
  expect(own.peekPhrase("from-uk")).toBe(card);
  expect(topic?.phrases).toContain(card);
  expect(topic?.summary).toBe(own.topics.find(({ id }) => id === conversationTopic));
  expect(own.phrases.map(({ id }) => id)).toEqual(library.phrases.map(({ id }) => id));
  const changed = own.phrases.filter((phrase, place) => phrase !== library.phrases[place]);
  expect(changed.map(({ meaning }) => meaning)).toEqual(["I'm from Canada."]);
  const inTopics = own.topics.flatMap(({ scenes }) => scenes.flatMap(({ phrases }) => phrases));
  expect(inTopics.map(({ meaning }) => meaning)).toEqual(own.phrases.map(({ meaning }) => meaning));
});

test("without a choice, or for a country without its own line, the library stays as it is", () => {
  for (const country of [undefined, "another", "from-uk", "from-atlantis", "retired"])
    expect(contentWithCountry(library, country)).toBe(library);
});

test("another choice takes the place of the first one, and the UK brings the library back", () => {
  const canada = contentWithCountry(library, "from-canada");
  expect(contentWithCountry(canada, "from-canada")).toBe(canada);
  const spain = contentWithCountry(canada, "from-spain");
  expect(spain.phrases.find(({ id }) => id === "from-uk")?.meaning).toBe("I'm from Spain.");
  expect(contentWithCountry(spain, "from-uk")).toBe(library);
  expect(contentWithCountry(spain, undefined)).toBe(library);
});

test("the Countries behind the card end on the own country, and the row does not speak of the UK", async () => {
  const own = contentWithCountry(library, "from-canada");
  const way = wordsOfPhrase(own, "from-uk");
  expect(way?.label).toBe("To name another country");
  expect(way?.set).toMatchObject({ id: "countries" });
  const { wordSets } = await own.loadLists();
  expect(wordSets.find(({ id }) => id === "countries")).toMatchObject({
    saidWordId: "word-canada",
    phrase: { meaning: "I'm from Canada." },
  });
  expect(own.peekLists()?.wordSets).toBe(wordSets);
  expect(way?.set.phrase.meaning).toBe("I'm from Canada.");
});
