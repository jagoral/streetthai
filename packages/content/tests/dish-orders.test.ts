import { expect, test } from "vitest";
import { committedLibrary } from "../committed.ts";
import { dishMeats, dishOrders, type DishMeat } from "../dish-orders.ts";
import { createContentCatalog, parseStudioPack } from "../index.ts";
import { orderLinesOf } from "../order-lines.ts";

const catalog = createContentCatalog("internal", committedLibrary);
const dishes = Object.entries(dishOrders);
const orders = dishes.flatMap(([, dish]) => dish.orders);

/** What is on the usual plate of the dishes whose short order names no choice. "none" is a dish without meat, fish or egg. */
const mainThings: Readonly<Record<string, RegExp | "none">> = {
  "gai-yang": /chicken/,
  "hoi-tod": /mussels.*egg/,
  "khao-kha-moo": /pork/,
  "khao-man-gai": /chicken/,
  "khao-mok-gai": /chicken/,
  "mango-smoothie": "none",
  "mango-sticky-rice": "none",
  "moo-ping": /pork/,
  "pad-pak-boong": "none",
  "sai-krok-isan": /pork/,
  "som-tam": /shrimp/,
  "sticky-rice": "none",
  "thai-iced-tea": "none",
};

/** The words for the usual choice of a dish, in its English line. */
const saidInEnglish: Readonly<Record<DishMeat, RegExp>> = {
  "minced-pork": /minced pork/,
  pork: /pork/,
  "crispy-pork": /crispy pork/,
  chicken: /chicken/,
  beef: /beef/,
  shrimp: /shrimp/,
  seafood: /seafood/,
  duck: /duck/,
  "salted-fish": /salted fish/,
  plain: /egg/,
};

test("the line of every dish in the list names the main thing on its usual plate, as no picture shows which meat it is", async () => {
  const { dishes: listed } = await catalog.loadLists();
  expect(listed.filter(({ slug }) => mainThingOf(slug) === undefined)).toEqual([]);
  const silent = listed.filter(({ slug, name, description }) => {
    const words = mainThingOf(slug);
    return words instanceof RegExp && !words.test(`${name}, ${description}`.toLowerCase());
  });
  expect(silent.map(({ slug, description }) => `${slug}: ${description}`)).toEqual([]);
});

test("short orders belong to a dish of the library, and each has its own id", async () => {
  const slugs = new Set((await catalog.loadLists()).dishes.map(({ slug }) => slug));
  expect(Object.keys(dishOrders).filter((slug) => !slugs.has(slug))).toEqual([]);
  expect(new Set(orders.map(({ id }) => id)).size).toBe(orders.length);
});

test("a dish has one short order, or two to five that differ in the meat and in the button", () => {
  const wrong = dishes.filter(([, { orders: own, description }]) => {
    const choices = own.flatMap(({ choice }) => choice ?? []);
    const wanted = own.length === 1 ? 0 : own.length;
    return (
      own.length > 5 ||
      new Set(choices.map(({ meat }) => meat)).size !== wanted ||
      new Set(choices.map(({ name }) => name)).size !== wanted ||
      (description === undefined) !== (wanted === 0)
    );
  });
  expect(wrong).toEqual([]);
});

test("every meat is a choice of some dish", () => {
  const chosen = new Set(orders.flatMap(({ choice }) => choice?.meat ?? []));
  expect(dishMeats.filter((meat) => !chosen.has(meat))).toEqual([]);
});

test("no text of a short order promises that something is missing, and plain pad thai names its dried shrimp", () => {
  const texts = [
    ...orders.flatMap(({ meaning, choice }) => [meaning, choice?.name ?? ""]),
    ...dishes.flatMap(([, { name, description, advice, aboutLine }]) => [
      name,
      description,
      advice,
      aboutLine,
    ]),
  ].flatMap((text) => text ?? []);
  expect(
    texts.filter((text) => /\b(?:no|not|without|free|vegetarian|vegan)\b/iu.test(text)),
  ).toEqual([]);
  const plain = dishOrders["pad-thai"]?.orders.find(({ choice }) => choice?.meat === "plain");
  expect(plain?.meaning).toBe("Plain pad thai, usually with dried shrimp");
  expect(plain?.choice?.name).toBe("Plain, usually with dried shrimp");
});

const usualSom = "order-som-tam";
const usualKra = "order-pad-kra-pao-minced-pork";
const beefKra = "order-pad-kra-pao-beef";

test("a dish offers only the short orders that have their sound, the usual one first", async () => {
  const { getShortOrders } = await catalogWith([beefKra, usualKra]);
  const kra = await getShortOrders("pad-kra-pao");
  expect(kra?.orders.map(({ id }) => id)).toEqual([usualKra, beefKra]);
  expect(kra?.description).toBe(dishOrders["pad-kra-pao"]?.description);
  expect(kra?.orders[1]?.choice).toEqual({ meat: "beef", name: "Beef", from: 1, to: 2 });
  expect(kra?.orders[1]?.lines.female.clip).toBeDefined();
});

test("a dish has no short order while its usual one has no sound", async () => {
  const { getShortOrders } = await catalogWith([beefKra, usualSom]);
  expect(await getShortOrders("pad-kra-pao")).toBeUndefined();
  expect((await getShortOrders("som-tam"))?.orders).toHaveLength(1);
  expect(await getShortOrders("a-new-dish")).toBeUndefined();
});

test("a short order without a clip does not reach the browser", async () => {
  const { pack, line } = await sliceWith([usualSom]);
  const { clip: _clip, ...silent } = line.male;
  const words = pack.words.map((word) =>
    word.id === usualSom ? { ...word, lines: { ...word.lines, male: silent } } : word,
  );
  expect(orderLinesOf([pack]).map(({ id }) => id)).toEqual([usualSom]);
  expect(orderLinesOf([{ ...pack, words }])).toEqual([]);
});

/** The catalogue as it is once the orders of `ids` are recorded. */
async function catalogWith(ids: readonly string[]) {
  const { pack } = await sliceWith(ids);
  return createContentCatalog("internal", {
    ...committedLibrary,
    loadOrderLines: async () => orderLinesOf([pack]),
  });
}

/** The pack of the dishes with cards for `ids`, which say the line of a dish in place of their own. */
async function sliceWith(ids: readonly string[]) {
  const entry = committedLibrary.entries.find(({ id }) => id === "thin-slice");
  const pack = parseStudioPack(await entry?.load());
  const line = pack.dishes[0]?.sentences;
  if (line === undefined) throw new Error("the pack has no dishes");
  const words = ids.map((id) => ({ id, status: "generated" as const, meaning: id, lines: line }));
  return { pack: { ...pack, words }, line };
}

/** The words that the English line of a dish has to hold, or nothing when nobody wrote down what is on its plate. */
function mainThingOf(slug: string): RegExp | "none" | undefined {
  const meat = dishOrders[slug]?.orders[0].choice?.meat;
  return meat === undefined ? mainThings[slug] : saidInEnglish[meat];
}
