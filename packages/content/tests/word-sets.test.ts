import { describe, expect, test } from "vitest";
import {
  createContentCatalog,
  indexOf,
  libraryFrom,
  parseStudioPack,
  StudioPackError,
  type BuildMode,
  type PhraseAccess,
  type StudioPack,
} from "../index.ts";
import { pack, phraseCard, scene, topic } from "./builders.ts";

const clip = { url: "/clip.mp3", source: "preview" } as const;

const mango = [
  { soundSpelling: "má", tone: "high", joinsNext: true },
  { soundSpelling: "mûang", tone: "falling" },
] as const;
const banana = [{ soundSpelling: "glûai", tone: "falling" }] as const;
const like = { soundSpelling: "chɔ̂ɔp", tone: "falling" } as const;

const fruitWords = [word("word-banana", "banana", banana), word("word-mango", "mango", mango)];

describe("the Word Sets of a build", () => {
  test("a set has its words, and the access of the Topic of the phrase it ends on", async () => {
    const [set] = await wholeSets([topicPack({ access: "pass" }), fruitSet()]);
    expect(set).toMatchObject({
      id: "fruits",
      title: "Fruit",
      topicId: "fruit",
      access: "pass",
      hasPreviewAudio: true,
      phrase: { id: "like-mango", meaning: "I like mango." },
      words: [
        { id: "word-banana", meaning: "banana" },
        { id: "word-mango", meaning: "mango" },
      ],
    });
  });

  test("a list has the count of the words at once, and the words once they are loaded", async () => {
    const silent = word("word-banana", "banana", banana, {});
    const catalog = catalogOf([topicPack(), fruitSet({ words: [silent, fruitWords[1]] })]);
    expect(catalog.wordSets[0]).toMatchObject({ id: "fruits", wordCount: 1 });
    expect(catalog.wordSets[0]).not.toHaveProperty("words");
    expect(catalog.peekLists()).toBeUndefined();
    const lists = await catalog.loadLists();
    expect(catalog.peekLists()).toBe(lists);
    expect(lists.wordSets[0]).toMatchObject({
      ...catalog.wordSets[0],
      words: [{ meaning: "mango" }],
    });
  });

  test("the index has the words of a Topic, and none of a Word Set or of a pack with dishes", () => {
    const orders = parseStudioPack({
      ...pack({ id: "orders", phrases: [], prices: [], dishes: [] }),
      words: [word("order-mango", "Mango", mango)],
    });
    const index = indexOf([{ ...topicPack(), words: orders.words }, fruitSet(), orders]);
    expect(index.map(({ words }) => words.map(({ id }) => id))).toEqual([["order-mango"], [], []]);
  });

  test("lists that did not load are asked for again", async () => {
    let isOffline = true;
    const library = libraryFrom([topicPack(), fruitSet()]);
    const catalog = createContentCatalog("internal", {
      ...library,
      async loadLists() {
        if (isOffline) throw new TypeError("offline");
        return library.loadLists();
      },
    });
    await expect(catalog.loadLists()).rejects.toThrow("offline");
    isOffline = false;
    expect((await catalog.loadLists()).wordSets).toHaveLength(1);
  });

  test("a set knows the letters that English does not have, in the order of the intro", async () => {
    const words = [
      word("word-sour", "sour", [{ soundSpelling: "sɔ̂m", tone: "falling" }]),
      word("word-night", "night", [{ soundSpelling: "kʉʉn", tone: "mid" }]),
    ];
    const [set] = await wholeSets([topicPack(), fruitSet({ words })]);
    expect(set?.specialLetters).toEqual(["ʉ", "ɔ"]);
  });

  test("a set knows which of its words the phrase says", async () => {
    expect((await wholeSets([topicPack(), fruitSet()]))[0]?.saidWordId).toBe("word-mango");
  });

  test("of two words the phrase says, a set names the one its English has too", async () => {
    const words = [word("word-like", "be into", [like]), ...fruitWords];
    expect((await wholeSets([topicPack(), fruitSet({ words })]))[0]?.saidWordId).toBe("word-mango");
  });

  test("a set does not name a word without sound, even when the phrase says it", async () => {
    const words = [word("word-like", "be into", [like]), word("word-mango", "mango", mango, {})];
    expect((await wholeSets([topicPack(), fruitSet({ words })]))[0]?.saidWordId).toBe("word-like");
  });

  test("a set whose phrase says none of its words names no word", async () => {
    const set = fruitSet({ words: [word("word-banana", "banana", banana)] });
    expect((await wholeSets([topicPack(), set]))[0]).not.toHaveProperty("saidWordId");
  });

  test("a word without both clips is left out, and the set stays", async () => {
    const silent = word("word-banana", "banana", banana, {});
    const [set] = await wholeSets([topicPack(), fruitSet({ words: [silent, fruitWords[1]] })]);
    expect(set?.words.map(({ id }) => id)).toEqual(["word-mango"]);
  });

  test("a set without a word that has sound is not there", () => {
    const words = [word("word-banana", "banana", banana, {})];
    expect(catalogOf([topicPack(), fruitSet({ words })]).wordSets).toEqual([]);
  });

  test("a set waits until its phrase is there", () => {
    expect(catalogOf([fruitSet()]).wordSets).toEqual([]);
  });

  test("a live build hides a set that no native speaker checked", () => {
    const packs = [topicPack({ spotCheck: passed }), fruitSet()];
    expect(catalogOf(packs, "live").wordSets).toEqual([]);
    const checked = [topicPack({ spotCheck: passed }), fruitSet({ spotCheck: passed })];
    expect(catalogOf(checked, "live").wordSets).toHaveLength(1);
  });

  test("the sets follow the order of the groups, whatever the order of the Topics", () => {
    const early = topicPack({ id: "first-days", phraseId: "hello", sceneId: "hello-scene" });
    const colours = fruitSet({
      id: "colours",
      endsOn: "hello",
      words: [word("word-hello", "hello", banana)],
    });
    const fresh = fruitSet({
      id: "in-no-group",
      endsOn: "hello",
      words: [word("word-bye", "bye", banana)],
    });
    const { wordSets } = catalogOf([early, fresh, topicPack(), colours, fruitSet()]);
    expect(wordSets.map(({ id }) => id)).toEqual(["fruits", "colours", "in-no-group"]);
  });

  test("a loaded set has the lines of the words it shows", async () => {
    const catalog = catalogOf([topicPack(), fruitSet()]);
    const loaded = await catalog.loadWordSet("fruits");
    expect(loaded?.map(({ id, lines }) => [id, lines.male.syllables.length])).toEqual([
      ["word-banana", 1],
      ["word-mango", 2],
    ]);
    expect(await catalog.loadWordSet("fruit")).toBeUndefined();
  });
});

test("a pack of a Word Set holds words and no phrases", () => {
  const mixed = { ...pack({ id: "fruits" }), wordSet: { title: "Fruit", endsOn: "x" } };
  const parse = () => parseStudioPack(mixed);
  expect(parse).toThrow(StudioPackError);
  expect(parse).toThrow("wordSet:");
});

test("a note is at most 95 characters, so that it has two lines on a phone", () => {
  const note = "a".repeat(96);
  const parse = () => fruitSet({ note });
  expect(parse).toThrow(StudioPackError);
  expect(parse).toThrow("wordSet.note:");
  expect(fruitSet({ note: "a".repeat(95) }).wordSet?.note).toHaveLength(95);
});

const passed = { passed: true, reviewer: "A native speaker", date: "2026-12-25" };

function catalogOf(packs: readonly StudioPack[], mode: BuildMode = "user-testing") {
  return createContentCatalog(mode, libraryFrom(packs), []);
}

async function wholeSets(packs: readonly StudioPack[]) {
  return (await catalogOf(packs).loadLists()).wordSets;
}

interface Sound {
  readonly clip?: typeof clip;
}

function word(id: string, meaning: string, syllables: readonly object[], sound: Sound = { clip }) {
  const line = { thai: "มะม่วง", syllables, ...sound };
  return { id, status: "generated", meaning, lines: { male: line, female: line } };
}

interface BuiltSet {
  readonly id?: string;
  readonly endsOn?: string;
  readonly note?: string;
  readonly words?: readonly unknown[];
  readonly spotCheck?: typeof passed | null;
}

function fruitSet({
  id = "fruits",
  endsOn = "like-mango",
  note,
  words = fruitWords,
  spotCheck = null,
}: BuiltSet = {}): StudioPack {
  return parseStudioPack({
    ...pack({ id, phrases: [], prices: [], dishes: [], words, spotCheck }),
    wordSet: { title: "Fruit", endsOn, ...(note === undefined ? {} : { note }) },
  });
}

function likeMango(particle: "kráp" | "kâ", thai: string, tone: "high" | "falling") {
  return {
    thai,
    particle,
    syllables: [like, ...mango, { soundSpelling: particle, tone }],
    clip,
  };
}

interface BuiltTopic {
  readonly id?: string;
  readonly phraseId?: string;
  readonly sceneId?: string;
  readonly access?: PhraseAccess;
  readonly spotCheck?: typeof passed | null;
}

function topicPack({
  id = "fruit",
  phraseId = "like-mango",
  sceneId = "at-the-stall",
  access = "free",
  spotCheck = null,
}: BuiltTopic = {}): StudioPack {
  const card = phraseCard({
    id: phraseId,
    meaning: "I like mango.",
    lines: {
      male: likeMango("kráp", "ชอบมะม่วงครับ", "high"),
      female: likeMango("kâ", "ชอบมะม่วงค่ะ", "falling"),
    },
  });
  return parseStudioPack(
    pack({
      id,
      phrases: [card],
      prices: [],
      dishes: [],
      spotCheck,
      topic: topic({ access, scenes: [scene({ id: sceneId, phrases: [phraseId] })] }),
    }),
  );
}
