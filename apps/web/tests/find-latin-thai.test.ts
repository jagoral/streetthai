import { createContentCatalog, type SpokenLine } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { latinThai, simplified, type LatinThai } from "../src/features/words/latin-thai.ts";
import { countFound, findWords, isNothing, type Found } from "../src/features/words/find-words.ts";

const catalog = createContentCatalog("internal", committedLibrary);
const { phrases, topics, hasSoundIntro, getPhrase, loadLists, loadWordSet } = catalog;
const { wordSets: sets, dishes } = await loadLists();
const cards = (await Promise.all(sets.map(({ id }) => loadWordSet(id)))).flatMap(
  (set) => set ?? [],
);

test.each([
  ["sawatdee", "hello"],
  ["Sawasdee krap", "hello"],
  ["sawadee ka", "hello"],
  ["sa-wat-dii", "hello"],
  ["sà-wàt-dii", "hello"],
  ["khop khun", "thank-you"],
  ["kop kun kha", "thank-you"],
  ["khob khun krub", "thank-you"],
  ["khop khun mak", "thank-you-so-much"],
  ["khor thot", "sorry"],
  ["mai pen rai", "no-worries"],
  ["Mai pen rai na ka", "no-worries"],
  ["aroy", "delicious"],
  ["arroy mak mak", "delicious"],
  ["chai", "thats-right"],
  ["chai khrap", "thats-right"],
  ["mai chai", "it-isnt"],
  ["sabai dee mai", "im-good"],
  ["tao rai", "how-much"],
  ["an nee thao rai", "how-much"],
  ["hong nam yoo nai", "where-toilet"],
  ["mai khao jai", "dont-understand"],
  ["mai phet", "not-spicy"],
  ["phet nit noi", "less-spicy"],
  ["check bin", "check-bill"],
  ["chuay duay", "help-me"],
  ["khop khun mak krap", "thank-you-so-much"],
  ["sawatdeekrap", "hello"],
  ["aroy na", "delicious"],
  ["chok dee", "good-luck"],
  ["sanook", "that-was-fun"],
  ["suay", "so-beautiful"],
  ["pai nai", "where-off-to"],
  ["lod dai mai", "lower-the-price"],
])("“%s” finds %s first", (typed, id) => {
  expect(find(typed).phrases[0]?.phrase.id).toBe(id);
});

test("every spelling finds its lines and nothing else, also before a polite word", () => {
  for (const one of latinThai) {
    for (const spelling of one.spellings) {
      const found = find(spelling);
      expect({ spelling, ...idsOf(found) }).toEqual({
        spelling,
        phrases: one.phrases ?? [],
        words: spelling === "chai" ? ["word-chair"] : (one.words ?? []),
        others: [],
      });
      const { phrases: polite } = idsOf(find(`${spelling} krap`));
      expect({ spelling, polite }).toEqual({ spelling, polite: one.phrases ?? [] });
    }
  }
});

test("every line that is found has the word in its sound", async () => {
  const missing: string[] = [];
  for (const { spellings, ...one } of latinThai) {
    const [closest = ""] = spellings;
    const sounds = (await linesOf(one)).map(soundOf);
    expect(sounds.length).toBeGreaterThan(0);
    if (!sounds.every((sound) => sound.includes(loosely(closest)))) missing.push(closest);
  }
  expect(missing).toEqual([]);
});

test("no spelling stands at two words", () => {
  const all = latinThai.flatMap(({ spellings }) => [...new Set(spellings.map(simplified))]);
  expect(all.filter((spelling, index) => all.indexOf(spelling) !== index)).toEqual([]);
});

test("a part of a word, more words, an allergy and an ingredient find nothing", () => {
  const typed = [
    "sawat",
    "khop",
    "aroy sawatdee",
    "mai pen",
    "phae",
    "pae kung",
    "phae thua",
    "mai sai thua",
    "mai sai kung",
    "thua",
    "nam pla",
    "ped",
  ];
  expect(typed.filter((text) => !isNothing(find(text)))).toEqual([]);
});

test("how dishes are found is said for a refusal and for nothing else here", () => {
  expect(find("mai sai prik").saysHowDishesAreFound).toBe(true);
  expect(find("mai khao jai").saysHowDishesAreFound).toBe(false);
  expect(find("aroy").saysHowDishesAreFound).toBe(false);
});

test("“tones” and “alphabet” lead to How to read the sounds, where the app has it", () => {
  const typed = ["tones", "tone", "Thai alphabet", "the thai tones", "pronunciation", "vowels"];
  expect(typed.filter((text) => !find(text).leadsToSounds)).toEqual([]);
  expect(countFound(find("alphabet"))).toBe("how to read the sounds");
  expect(find("alphabet").saysHowDishesAreFound).toBe(false);
  expect(find("hello").leadsToSounds).toBe(false);
  expect(find("the thai").leadsToSounds).toBe(false);
  const without = findWords({ sets, phrases, topics, dishes, hasSoundIntro: false }, "alphabet");
  expect(without?.leadsToSounds).toBe(false);
});

function find(text: string): Found {
  const found = findWords({ sets, phrases, topics, dishes, hasSoundIntro }, text);
  if (found === undefined) throw new Error(`"${text}" is too short to look for`);
  return found;
}

function idsOf(found: Found) {
  return {
    phrases: found.phrases.map(({ phrase }) => phrase.id),
    words: found.words.map(({ word }) => word.id),
    others: [...found.sets, ...found.topics, ...found.dishes],
  };
}

async function linesOf({ phrases: ids = [], words = [] }: Omit<LatinThai, "spellings">) {
  const found = await Promise.all(ids.map(getPhrase));
  return [...found, ...cards.filter(({ id }) => words.includes(id))].flatMap((card) =>
    card === undefined ? [] : [card.lines.male],
  );
}

function soundOf({ syllables }: SpokenLine): string {
  return loosely(syllables.map(({ soundSpelling }) => soundSpelling).join(""));
}

/** One letter for what Latin letters cannot tell apart. */
function loosely(sound: string): string {
  const plain = sound.normalize("NFD").replaceAll(/\p{M}/gu, "");
  const latin = plain.replaceAll(/ɔ+/g, "o").replaceAll(/ʉ+/g, "u").replaceAll(/ɛ+/g, "e");
  const single = latin
    .replaceAll("oo", "o")
    .replaceAll(/ə+/g, "oe")
    .replaceAll("bp", "p")
    .replaceAll("dt", "t");
  return simplified(single).replaceAll("ae", "e").replaceAll("g", "k");
}
