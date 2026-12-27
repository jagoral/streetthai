import { expect, test } from "vitest";
import { committedLibrary } from "../committed.ts";
import { createContentCatalog, lineWords, parseStudioPack, voices } from "../index.ts";
import { newVerbLines, verbLinesOf, verbUses } from "../verb-lines.ts";

const packs = await Promise.all(
  committedLibrary.entries.map(async ({ load }) => parseStudioPack(await load())),
);
const lines = verbLinesOf(packs);

test("the lines of the verbs are made from the packs, so run content:topics after a change to one", async () => {
  expect(await committedLibrary.loadVerbLines()).toEqual(lines);
});

test('each verb of "Go, eat, sleep, buy" has two or three uses, in the order of the set', () => {
  const set = packs.find(({ id }) => id === "everyday-actions");
  expect(Object.keys(verbUses)).toEqual(set?.words.map(({ id }) => id));
  const counts = Object.values(verbUses).map((uses) => uses.length);
  expect(counts.filter((count) => count < 2 || count > 3)).toEqual([]);
});

test("only a line that waits for its sound is missing", () => {
  const voiced = new Set(packs.flatMap(({ words }) => words.map(({ id }) => id)));
  const waiting = newVerbLines.filter(({ line }) => !voiced.has(line)).length;
  expect(lines).toHaveLength(Object.values(verbUses).flat().length - waiting);
});

test("the marked word is the verb in both voices, and drinking is also said with the word for eating", () => {
  const marked = lines.flatMap(({ verb, verbAt, lines: said }) =>
    voices.map((voice) => {
      const word = lineWords(said[voice])[verbAt];
      const spelling = word?.syllables.map(({ soundSpelling }) => soundSpelling).join("-");
      return `${verb} ${spelling}`;
    }),
  );
  expect([...new Set(marked)]).toEqual([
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

test("a word that is no verb of the set has no uses", async () => {
  const { getVerbUses } = createContentCatalog("internal", committedLibrary);
  expect(await getVerbUses("word-doctor")).toEqual([]);
});

function isExtra(key: string): boolean {
  return !["id", "meaning", "isAnswer", "verbAt", "lines"].includes(key);
}
