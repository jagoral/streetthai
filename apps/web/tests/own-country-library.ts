import {
  createContentCatalog,
  libraryFrom,
  parseStudioPack,
  type PhraseLine,
  type StudioPack,
} from "@streetthai/content";
import fixture from "../../../src/content/fixtures/first-conversation.json";

const packs = fixture.map(parseStudioPack);
const example = packs.flatMap(({ phrases }) => phrases).find(({ id }) => id === "from-uk");
if (example === undefined) throw new Error("the fixture has no example of a country");
const { status, lines } = example;

/** The frozen Topics of the first conversation, with a line of its own for Canada and for Spain, and the Countries. */
export const countryLibrary = createContentCatalog(
  "internal",
  libraryFrom([...packs.map(withLines), countriesPack()]),
);

function withLines(pack: StudioPack): StudioPack {
  if (!pack.phrases.some(({ id }) => id === "from-uk")) return pack;
  const own = ["Canada", "Spain"].map((name) => {
    const id = `from-${name.toLowerCase()}`;
    return {
      id,
      status,
      meaning: `I'm from ${name}.`,
      lines: { male: withClip(lines.male, id, name), female: withClip(lines.female, id, name) },
    };
  });
  return { ...pack, words: [...pack.words, ...own] };
}

function countriesPack(): StudioPack {
  const words = ["the UK", "Canada", "Spain"].map((name) => ({
    id: `word-${name.toLowerCase().replace(" ", "-")}`,
    status,
    meaning: name,
    lines,
  }));
  return {
    id: "countries",
    automatedChecksPassed: true,
    spotCheck: null,
    isWhole: true,
    wordSet: { title: "Countries", note: "Say your country last.", endsOn: "from-uk" },
    phrases: [],
    prices: [],
    dishes: [],
    words,
    buildUps: [],
  };
}

function withClip(line: PhraseLine, id: string, name: string): PhraseLine {
  if (line.clip === undefined) return line;
  const wordMeanings = line.wordMeanings?.with(-1, name);
  return { ...line, wordMeanings, clip: { ...line.clip, url: `${line.clip.url}?${id}` } };
}
