import { expect, test } from "vitest";
import {
  conversationTopic,
  conversationTopicTitle,
  helloTopicTitle,
  helloTopic,
  moreConversationCountries,
  moreConversationOccupations,
  createContentCatalog,
  dishKinds,
  indexOf,
  parseStudioPack,
  voices,
  wordGroups,
  type DishKind,
} from "../index.ts";
import { listsOf } from "../lists.ts";
import { orderLinesOf } from "../order-lines.ts";
import { topicLinesOf, topicSamples } from "../topic-lines.ts";
import { committedLibrary } from "../committed.ts";
import { cardsOf } from "./builders.ts";

const catalog = createContentCatalog("user-testing", committedLibrary);
const [phrases, prices, dishes] = await Promise.all([
  cardsOf(catalog),
  catalog.listPrices(),
  catalog.listDishes(),
]);

test("in every group of Word Sets the free ones stand first, before those of the Thailand Pass", () => {
  const free = new Set(
    catalog.wordSets.flatMap(({ id, access }) => (access === "free" ? [id] : [])),
  );
  const shown = new Set(catalog.wordSets.map(({ id }) => id));
  const wrong = wordGroups.filter(({ setIds }) => {
    const access = setIds.filter((id) => shown.has(id)).map((id) => free.has(id));
    return access.lastIndexOf(true) > access.indexOf(false) && access.includes(false);
  });
  expect(free.size).toBeGreaterThan(0);
  expect(wrong.map(({ title }) => title)).toEqual([]);
});

test("invited testers get phrases, prices and dishes, each generated and under its own id", async () => {
  for (const items of [phrases, prices, dishes]) expect(items.length).toBeGreaterThan(0);
  const ids = [...[...phrases, ...prices].map(({ id }) => id), ...dishes.map(({ slug }) => slug)];
  expect(new Set(ids).size).toBe(ids.length);
  const statuses = [...phrases, ...prices, ...dishes].map((item) => item.status);
  expect(new Set(statuses)).toEqual(new Set(["generated"]));
});

test("every word of a dish order has its meaning in both voices, also after a pack is published again", () => {
  const unexplained = dishes.filter(({ sentences }) =>
    voices.some((voice) => sentences[voice].wordMeanings === undefined),
  );
  expect(unexplained.map(({ slug }) => slug)).toEqual([]);
});

test("the dishes stand like a menu: kind after kind, the best known first", async () => {
  const { dishes: listed } = await catalog.loadLists();
  const slugsOf = (wanted: DishKind) =>
    listed.filter(({ kind }) => kind === wanted).map(({ slug }) => slug);
  const menu = dishKinds.map((kind) => [kind, slugsOf(kind)] as const);
  expect(Object.fromEntries(menu)).toMatchInlineSnapshot(`
    {
      "curries-soups": [
        "tom-yum-goong",
        "green-curry",
        "massaman-curry",
        "tom-kha-gai",
        "panang-curry",
      ],
      "drinks": [
        "thai-iced-tea",
        "mango-smoothie",
      ],
      "grilled-salads": [
        "som-tam",
        "moo-ping",
        "gai-yang",
        "larb-moo",
        "nam-tok-moo",
        "sai-krok-isan",
        "hoi-tod",
      ],
      "noodles": [
        "pad-thai",
        "khao-soi",
        "boat-noodles",
        "pad-see-ew",
        "tom-yum-noodles",
      ],
      "rice": [
        "pad-kra-pao",
        "khao-man-gai",
        "khao-pad",
        "khao-kha-moo",
        "khao-mok-gai",
        "khao-kai-jiao",
        "joke",
      ],
      "sweets": [
        "mango-sticky-rice",
      ],
      "vegetables-sides": [
        "pad-pak-boong",
        "kana-moo-krob",
        "sticky-rice",
      ],
    }
  `);
  expect(listed.map(({ slug }) => slug)).toEqual(menu.flatMap(([, slugs]) => slugs));
  expect(dishes.map(({ slug }) => slug)).toEqual(listed.map(({ slug }) => slug));
  expect(catalog.dishCount).toBe(listed.length);
});

test("a simple phrase leads to its longer or more polite version, in another Topic too", () => {
  const pairs = catalog.phrases.flatMap(({ id }) => {
    const fuller = catalog.fullerVersion(id);
    return fuller === undefined ? [] : [[id, fuller.id]];
  });
  expect(Object.fromEntries(pairs)).toEqual({
    "thank-you": "thank-you-so-much",
    "holy-basil-and-egg": "order-holy-basil",
    "not-my-order": "didnt-order-this",
    "have-a-look": "see-that-one",
    "check-bill": "bill-in-a-restaurant",
    "try-it-on": "try-this-shirt",
    "turn-left-here": "turn-left-up-ahead",
    "photo-please": "photo-of-us",
    "whats-this": "whats-this-in-thai",
  });
  expect(catalog.fullerVersion("check-bill")?.access).toBe("pass");
});

test("the index is made from the packs, so run content:topics after a change to one", async () => {
  const { index, entries } = committedLibrary;
  const packs = await Promise.all(entries.map(async ({ load }) => parseStudioPack(await load())));
  expect(index).toEqual(indexOf(packs));
});

test("the lists are made from the packs, so run content:topics after a change to one", async () => {
  const { entries, loadLists } = committedLibrary;
  const packs = await Promise.all(entries.map(async ({ load }) => parseStudioPack(await load())));
  expect(await loadLists()).toEqual(listsOf(packs));
});

test("the lines for a dish are made from the packs, so run content:topics after a change to one", async () => {
  const { entries, loadOrderLines } = committedLibrary;
  const packs = await Promise.all(entries.map(async ({ load }) => parseStudioPack(await load())));
  expect(await loadOrderLines()).toEqual(orderLinesOf(packs));
});

test("the phrases of the landing page are made from the packs, one for each Topic", async () => {
  const { entries, loadTopicLines } = committedLibrary;
  const packs = await Promise.all(entries.map(async ({ load }) => parseStudioPack(await load())));
  const lines = topicLinesOf(packs);
  expect(await loadTopicLines()).toEqual(lines);
  expect(lines.map(({ topicId }) => topicId)).toEqual(catalog.topics.map(({ id }) => id));
  expect(lines.map(({ id }) => id)).toEqual(Object.values(topicSamples));
});

test("the first conversation is said to be in Topics by their real titles", () => {
  expect(titleOf(conversationTopic)).toBe(conversationTopicTitle);
  expect(titleOf(helloTopic)).toBe(helloTopicTitle);
});

test('each country behind "Another country" has its own recorded line in both voices', async () => {
  const topic = await catalog.loadTopic(helloTopic);
  const recorded = topic?.words.filter(({ lines }) => voices.every((voice) => lines[voice].clip));
  expect(recorded?.map(({ id }) => id)).toEqual(
    expect.arrayContaining([...moreConversationCountries]),
  );
});

test('all seven jobs behind "Another job" stand there with their sound', async () => {
  const jobs = (await catalog.getFirstConversation())?.moreOccupations;
  expect(jobs?.map(({ id }) => id)).toEqual([...moreConversationOccupations]);
  expect(jobs).toHaveLength(7);
  for (const { lines } of jobs ?? [])
    for (const voice of voices) expect(lines[voice].clip).toBeDefined();
});

test("the words that open Listen to prices say only twenty and only sixty", async () => {
  for (const [set, id, meaning] of [
    ["numbers", "word-twenty", "twenty"],
    ["building-numbers", "word-sixty", "sixty"],
  ] as const) {
    const word = (await catalog.loadWordSet(set))?.find((card) => card.id === id);
    const meanings = voices.map((voice) => word?.lines[voice].wordMeanings);
    expect(meanings).toEqual([[meaning], [meaning]]);
  }
});

test("exactly these everyday phrases are free, and the Thailand Pass opens others", () => {
  const free = phrases.filter((card) => card.access === "free");
  const pass = phrases.filter((card) => card.access === "pass");
  expect(new Set(free.map((card) => card.id))).toEqual(
    new Set([
      "hello",
      "eaten-yet",
      "eaten-already",
      "not-yet-hungry",
      "where-off-to",
      "out-for-walk",
      "hows-it-going",
      "im-good",
      "three-days",
      "do-you-like-thailand",
      "yes-i-like-it",
      "table-for-two",
      "so-hot-today",
      "sorry",
      "thank-you",
      "thank-you-so-much",
      "really-really-delicious",
      "awesome",
      "im-off-see-you",
      "my-name-sam",
      "and-you",
      "whats-your-name",
      "sorry-what",
      "say-that-again",
      "how-do-you-say",
      "nice-to-meet-you",
      "where-from",
      "from-uk",
      "on-holiday",
      "live-here",
      "what-do-you-do",
      "work-online",
      "im-a-teacher",
      "work-at-a-company",
      "studying",
      "retired",
      "not-spicy",
      "no-chili",
      "takeaway",
      "eat-here",
      "no-bag",
      "to-this-place",
      "bottle-of-water",
      "less-sweet",
      "delicious",
      "how-much",
      "check-bill",
      "can-i-pay-by-card",
      "pay-cash",
      "stop-here",
      "where-toilet",
      "dont-understand",
      "speak-slowly",
      "learning-thai",
      "im-lost",
      "help-me",
      "to-hospital",
      "call-an-ambulance",
      "call-the-police",
      "no-worries",
      "have-this-one",
      "no-thank-you",
      "yes-please",
      "thats-right",
      "it-isnt",
      "dont-know",
      "ok-can-do",
      "speak-a-little-thai",
    ]),
  );
  expect(pass.length).toBeGreaterThan(0);
});

test("a live build loads nothing until a native spot-check passes", async () => {
  const live = createContentCatalog("live", committedLibrary);
  expect([live.topics, live.phrases, live.dishCount, live.priceCount]).toEqual([[], [], 0, 0]);
  expect(await live.listPrices()).toEqual([]);
  expect(await live.loadLists()).toEqual({ wordSets: [], dishes: [] });
});

test("every line, replies included, has a Preview Audio clip on R2 in both voices, and no clip says two things", () => {
  const lines = voices.flatMap((voice) => [
    ...phrases.flatMap((card) => [
      card.lines[voice],
      ...card.replyVariants.map((reply) => reply.lines[voice]),
    ]),
    ...prices.map((item) => item.lines[voice]),
    ...dishes.map((dish) => dish.sentences[voice]),
  ]);
  const clips = lines.map((line) => line?.clip);
  expect(clips.length).toBeGreaterThan(0);
  expect(new Set(clips.map((clip) => clip?.source))).toEqual(new Set(["preview"]));
  const saidBy = Map.groupBy(lines, (line) => line?.clip?.url);
  for (const said of saidBy.values()) {
    expect(new Set(said.map((line) => line?.thai)).size).toBe(1);
  }
  for (const clip of clips) {
    expect(clip?.url).toMatch(/^https:\/\/audio\.streetthai\.app\/preview\/[a-z0-9-]+\/.+\.mp3$/);
  }
});

test("every clip a ball can ride starts each syllable once, in order and inside the clip", () => {
  const lines = voices.flatMap((voice) => [
    ...phrases.flatMap((card) => [
      card.lines[voice],
      ...card.replyVariants.map((reply) => reply.lines[voice]),
    ]),
    ...dishes.map((dish) => dish.sentences[voice]),
  ]);
  expect(lines.length).toBeGreaterThan(0);
  const wrong = lines.filter(({ syllables, clip }) => {
    const { starts = [], ends = [], length = 0 } = clip?.timing ?? {};
    const inOrder = starts.every((start, index) => {
      const end = ends[index] ?? Number.NaN;
      return (
        start > (starts[index - 1] ?? -1) && start < end && end <= (starts[index + 1] ?? length)
      );
    });
    return starts.length !== syllables.length || ends.length !== syllables.length || !inOrder;
  });
  expect(wrong.map(({ clip }) => clip?.url)).toEqual([]);
});

test("each voice says at least four different prices, so every drill question has four choices", () => {
  for (const voice of voices) {
    const amounts = prices.filter((item) => item.lines[voice]?.clip).map((item) => item.amount);
    expect(new Set(amounts).size).toBeGreaterThanOrEqual(4);
  }
});

test("every phrase has Reply Variants or a Cue, so a Learner knows when it is said", () => {
  const alone = phrases.filter((card) => card.replyVariants.length === 0 && card.cue === undefined);
  expect(alone.map(({ id }) => id)).toEqual([]);
});

function titleOf(topic: string): string | undefined {
  return catalog.topics.find(({ id }) => id === topic)?.title;
}
