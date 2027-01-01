import { expect, test } from "vitest";
import { committedLibrary } from "../committed.ts";
import {
  createContentCatalog,
  hasBothVoices,
  lineWords,
  parseStudioPack,
  voices,
} from "../index.ts";
import { notOrQuestion } from "../not-or-question.ts";
import { hobbyUses, verbLinesOf, verbUses } from "../verb-lines.ts";

const packs = await Promise.all(
  committedLibrary.entries.map(async ({ load }) => parseStudioPack(await load())),
);
const lines = verbLinesOf(packs);
const voiced = new Set(packs.flatMap(({ words }) => words.map(({ id }) => id)));

test("the lines of the verbs and hobbies are made from the packs, so run content:topics after a change to one", async () => {
  expect(await committedLibrary.loadVerbLines()).toEqual(lines);
});

test('each verb of "Go, eat, sleep, buy" has two or three uses, in the order of the set', () => {
  const set = packs.find(({ id }) => id === "everyday-actions");
  expect(Object.keys(verbUses)).toEqual(set?.words.map(({ id }) => id));
  const counts = Object.values(verbUses).map((uses) => uses.length);
  expect(counts.filter((count) => count < 2 || count > 3)).toEqual([]);
});

test('each word of "Hobbies" that has its sound has three uses, in the order of the set', () => {
  const set = packs.find(({ id }) => id === "free-time-activities");
  const ids = Object.keys(hobbyUses).filter((id) => voiced.has(id));
  expect(ids).toEqual(set?.words.map(({ id }) => id));
  const counts = Object.values(hobbyUses).map((uses) => uses.length);
  expect(counts.filter((count) => count !== 3)).toEqual([]);
});

test.each([
  ["verbs", verbUses],
  ["hobbies", hobbyUses],
])("of the %s only a line that waits for its sound, or for its word, is missing", (_set, all) => {
  const ready = Object.entries(all).flatMap(([word, uses]) =>
    uses.flatMap((use) =>
      voiced.has(use.says ?? word) && (!("line" in use) || voiced.has(use.line)) ? [word] : [],
    ),
  );
  expect(lines.filter(({ verb }) => verb in all).map(({ verb }) => verb)).toEqual(ready);
});

test("the marked word is the verb in both voices, and drinking is also said with the word for eating", () => {
  expect(markedIn(verbUses)).toEqual([
    "word-do-go bpai",
    "word-do-come maa",
    "word-do-eat gin",
    "word-do-drink dʉ̀ʉm",
    "word-do-drink gin",
    "word-do-buy sʉ́ʉ",
    "word-do-sit nâng",
    "word-do-walk dəən",
    "word-do-sleep nɔɔn",
    "word-do-wake-up dtʉ̀ʉn",
    "word-do-work tam-ngaan",
    "word-do-wait rɔɔ",
  ]);
});

test("all words of a hobby are marked, in both voices", () => {
  const spellings = packs
    .flatMap(({ words }) => words)
    .filter(hasBothVoices)
    .filter(({ id }) => lines.some(({ verb }) => verb === id && id in hobbyUses))
    .map(({ id, lines: said }) => `${id} ${spellingOf(lineWords(said.male))}`);
  expect(markedIn(hobbyUses)).toEqual(spellings);
  expect(spellings).toContain("word-listening-to-music fang pleeng");
});

test("without the Pass the verbs say these lines of a paid Topic and no others, and load nothing else of it", async () => {
  const loaded = new Set<string>();
  const { topics, getVerbUses } = createContentCatalog("internal", {
    ...committedLibrary,
    entries: committedLibrary.entries.map(({ id, load }) => ({
      id,
      load: () => {
        loaded.add(id);
        return load();
      },
    })),
  });
  const paid = new Set(topics.flatMap(({ id, access }) => (access === "pass" ? [id] : [])));
  const said = (await Promise.all(Object.keys(verbUses).map(getVerbUses))).flat();
  const isPaid = new Map(lines.map(({ id, packId }) => [id, paid.has(packId)]));
  expect(said.flatMap(({ id, meaning }) => (isPaid.get(id) ? [meaning] : []))).toEqual([
    "My food hasn't come yet.",
    "Have you had enough water?",
    "Can I go and get some water?",
    "Where do I buy a ticket?",
    "I'd like to buy a SIM card.",
    "No, I bought it at the market.",
    "Can I sit here?",
    "Someone's sitting here.",
    "You can walk from here.",
    "I can't sleep.",
    "I'm waiting in front of the building.",
  ]);
  expect(said.flatMap((use) => Object.keys(use)).filter(isExtra)).toEqual([]);
  expect([...loaded]).toEqual([]);
});

test("the note about mâi and mái has a question and its answer with the same words, for free", async () => {
  const loaded: string[] = [];
  const { topics, phrases, getVerbUses } = createContentCatalog("internal", {
    ...committedLibrary,
    entries: committedLibrary.entries.map(({ id, load }) => ({
      id,
      load: () => {
        loaded.push(id);
        return load();
      },
    })),
  });
  const said = await getVerbUses(notOrQuestion.id);
  expect(
    said.map(({ meaning, verbAt, lines: { male, female } }) => [
      meaning,
      spellingOf(lineWords(male)),
      spellingOf(lineWords(female)),
      spellingOf(lineWords(male).slice(verbAt, verbAt + 1)),
    ]),
  ).toEqual([
    ["Would you like a bag?", "ao tǔng mái kráp", "ao tǔng mái ká", "mái"],
    ["I don't want a bag.", "mâi ao tǔng kráp", "mâi ao tǔng kâ", "mâi"],
  ]);
  expect(said.flatMap((use) => Object.keys(use)).filter(isExtra)).toEqual([]);
  expect(loaded).toEqual([]);
  const free = new Set(topics.flatMap(({ id, access }) => (access === "free" ? [id] : [])));
  expect(phrases.filter(({ topicId }) => free.has(topicId))).toHaveLength(68);
  expect(phrases.find(({ id }) => id === "take-two")?.access).toBe("pass");
});

test("a word that is no verb of the set has no uses", async () => {
  const { getVerbUses } = createContentCatalog("internal", committedLibrary);
  expect(await getVerbUses("word-doctor")).toEqual([]);
});

function isExtra(key: string): boolean {
  return !["id", "meaning", "isAnswer", "verbAt", "verbLength", "lines"].includes(key);
}

function markedIn(all: Readonly<Record<string, unknown>>): readonly string[] {
  const marked = lines
    .filter(({ verb }) => verb in all)
    .flatMap(({ verb, verbAt, verbLength, lines: said }) =>
      voices.map((voice) => {
        const words = lineWords(said[voice]).slice(verbAt, verbAt + verbLength);
        return `${verb} ${spellingOf(words)}`;
      }),
    );
  return [...new Set(marked)];
}

function spellingOf(words: ReturnType<typeof lineWords>): string {
  return words
    .map(({ syllables }) => syllables.map(({ soundSpelling }) => soundSpelling).join("-"))
    .join(" ");
}
