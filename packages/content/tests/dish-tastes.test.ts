import { expect, test } from "vitest";
import { committedLibrary } from "../committed.ts";
import { dishOrders } from "../dish-orders.ts";
import {
  createContentCatalog,
  dishTastes,
  hasBothVoices,
  moreOfMeat,
  orderChanges,
  parseStudioPack,
  type DishTaste,
} from "../index.ts";
import { orderLinesOf } from "../order-lines.ts";

const catalog = createContentCatalog("internal", committedLibrary);
const tastes = Object.entries(dishTastes);
const slugsWhere = (has: (taste: (typeof tastes)[number][1]) => boolean) =>
  tastes.flatMap(([slug, taste]) => (has(taste) ? [slug] : [])).toSorted();

test("every dish of the library has a taste, and no taste is left without its dish", async () => {
  const { dishes } = await catalog.loadLists();
  expect(Object.keys(dishTastes).toSorted()).toEqual(dishes.map(({ slug }) => slug).toSorted());
});

test("the lists that a Learner chooses by hold the dishes that two models checked", () => {
  expect(slugsWhere(({ heat }) => heat === "not-spicy")).toEqual([
    "gai-yang",
    "hoi-tod",
    "joke",
    "khao-kai-jiao",
    "khao-kha-moo",
    "khao-man-gai",
    "khao-mok-gai",
    "khao-pad",
    "mango-smoothie",
    "mango-sticky-rice",
    "moo-ping",
    "pad-see-ew",
    "pad-thai",
    "sai-krok-isan",
    "sticky-rice",
    "thai-iced-tea",
  ]);
  expect(slugsWhere(({ heat }) => heat === "spicy")).toEqual([
    "boat-noodles",
    "green-curry",
    "larb-moo",
    "nam-tok-moo",
    "pad-kra-pao",
    "panang-curry",
    "som-tam",
    "tom-yum-goong",
    "tom-yum-noodles",
  ]);
  expect(slugsWhere(({ isFried }) => isFried === false)).toEqual([
    "gai-yang",
    "green-curry",
    "joke",
    "khao-kha-moo",
    "khao-man-gai",
    "larb-moo",
    "mango-sticky-rice",
    "massaman-curry",
    "moo-ping",
    "nam-tok-moo",
    "panang-curry",
    "sai-krok-isan",
    "som-tam",
    "sticky-rice",
    "tom-kha-gai",
    "tom-yum-goong",
  ]);
});

test("the words of a dish say the same about chili as its list", () => {
  const saidOf = {
    "not-spicy": /^(not spicy|(very )?sweet)$/,
    "a-little": /^a little spicy$/,
    spicy: /^(very )?spicy$/,
  } as const;
  expect(slugsWhere(({ heat, words }) => !saidOf[heat].test(words[0]))).toEqual([]);
  expect(
    slugsWhere(({ hotBeside, words }) => hotBeside !== undefined && words[0] !== "not spicy"),
  ).toEqual([]);
  expect(slugsWhere(({ isPeppery }) => isPeppery === true)).toEqual(["hoi-tod", "joke"]);
  expect(
    slugsWhere(({ isPeppery, words }) => isPeppery === true && words[0] !== "not spicy"),
  ).toEqual([]);
});

test("a description calls no dish mild that can be spicy", async () => {
  const { dishes } = await catalog.loadLists();
  const mild = dishes.filter(({ description }) => /\bmild\b/i.test(description));
  const spicy = mild.filter(({ slug }) => dishTastes[slug]?.heat !== "not-spicy");
  expect(spicy.map(({ slug }) => slug)).toEqual([]);
});

test("nothing about a dish says that something is missing from it, or that it is good for somebody", () => {
  const promise =
    /\b(no|without|free|contains?|safe|health\w*|vegetarian|vegan|halal|allerg\w*|gluten|dairy)\b/i;
  const said = tastes.flatMap(([, { words, advice = [] }]) => [...words, ...advice]);
  expect(said.filter((text) => promise.test(text))).toEqual([]);
});

interface SpokenCard {
  readonly id: string;
  readonly lines: Readonly<Record<"male" | "female", object>>;
}

test("a change stays out of the app until both voices have its sound", async () => {
  const entry = committedLibrary.entries.find(({ id }) => id === "street-food");
  const pack = parseStudioPack(await entry?.load());
  const withSilent = (voice: "male" | "female") => {
    const silenced = <Card extends SpokenCard>(card: Card) =>
      card.id === "less-oil"
        ? { ...card, lines: { ...card.lines, [voice]: { ...card.lines[voice], clip: undefined } } }
        : card;
    const words = pack.words.filter(hasBothVoices).map(silenced);
    return { ...pack, phrases: pack.phrases.map(silenced), words };
  };
  const idsOf = (one: typeof pack) => orderLinesOf([one]).map(({ id }) => id);
  expect(idsOf(pack)).toContain("less-oil");
  for (const voice of ["male", "female"] as const) {
    expect(idsOf(withSilent(voice))).toEqual(idsOf(pack).filter((id) => id !== "less-oil"));
  }
});

test("a dish shows at most five changes, of which one asks for more of its meat, and has each only once", () => {
  expect(slugsWhere((taste) => buttonsOf(taste) > 5)).toEqual([]);
  expect(slugsWhere(({ changes }) => new Set(changes).size < changes.length)).toEqual([]);
});

test("a dish asks for more only of a meat that it is ordered with", () => {
  const wrong = tastes.flatMap(([slug, { changes }]) => {
    const usual = dishOrders[slug]?.orders.flatMap(({ choice }) => choice?.meat ?? []) ?? [];
    return Object.entries(moreOfMeat)
      .filter(([meat, id]) => changes.includes(id) && !usual.some((one) => one === meat))
      .map(([meat]) => `${slug} ${meat}`);
  });
  expect(wrong).toEqual([]);
});

test("a note on a change belongs to a change of the dish and never promises that something is not in it", () => {
  const notes = tastes.flatMap(([slug, { changes, changeNotes = {} }]) =>
    Object.entries(changeNotes).map(([id, note]) => ({
      slug,
      isAsked: changes.some((change) => change === id),
      promises: /\b(free|without|safe|healthy)\b/iu.test(note),
    })),
  );
  expect(notes).toEqual([
    { slug: "pad-thai", isAsked: true, promises: false },
    { slug: "som-tam", isAsked: true, promises: false },
  ]);
});

test("a dish that is always hot can be asked for with less, or says why not", () => {
  expect(
    slugsWhere(
      ({ heat, changes, advice = [] }) =>
        heat === "spicy" && !changes.includes("less-spicy") && advice.length === 0,
    ),
  ).toEqual([]);
});

test("nobody is offered the sauce on the side where it comes in its own bowl", () => {
  const inItsOwnBowl = tastes.filter(([, { advice = [] }]) =>
    advice.some((sentence) => sentence.includes("in its own bowl")),
  );
  expect(inItsOwnBowl.map(([slug]) => slug).toSorted()).toEqual([
    "gai-yang",
    "khao-man-gai",
    "khao-mok-gai",
  ]);
  expect(
    inItsOwnBowl.flatMap(([slug, { changes }]) =>
      changes.includes("sauce-on-the-side") ? [slug] : [],
    ),
  ).toEqual([]);
});

test("a dish says only changes with sound, in its own order", async () => {
  const [less, none] = await catalog.getOrderChanges("som-tam");
  expect(less).toMatchObject({ id: "less-spicy", name: "Less spicy" });
  expect(none).toMatchObject({ id: "no-chili", name: "No chili" });
  expect(less?.lines.male.clip?.url).toMatch(/less-spicy-male/);
  expect(less?.lines.female.particle).toBe("kâ");
  expect(await catalog.getOrderChanges("green-curry")).toEqual([]);
  expect(await catalog.getOrderChanges("a-new-dish")).toEqual([]);
});

test("every change that has a name is asked for by a dish, so no other line goes to the browser", () => {
  const asked = new Set<string>(tastes.flatMap(([, { changes }]) => changes));
  expect(Object.keys(orderChanges).toSorted()).toEqual([...asked].toSorted());
});

test("without the Pass a dish says these lines of a paid Topic and no others, and loads nothing else of it", async () => {
  const loaded = new Set<string>();
  const { topics, listDishes, getOrderChanges } = createContentCatalog("internal", {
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
  const packs = await Promise.all(committedLibrary.entries.map(({ load }) => load()));
  const lines = orderLinesOf(packs.map(parseStudioPack));
  const said = await Promise.all((await listDishes()).map(({ slug }) => getOrderChanges(slug)));
  const open = new Set<string>(said.flat().map(({ id }) => id));
  const paidAndOpen = lines.filter(({ id, packId }) => open.has(id) && paid.has(packId));
  expect(paidAndOpen.map(({ id }) => id).toSorted()).toEqual([
    "boiled-egg",
    "chicken-breast",
    "fewer-noodles",
    "fried-egg",
    "less-ice",
    "less-oil",
    "less-rice",
    "less-spicy",
    "more-beef",
    "more-chicken",
    "more-crispy-pork",
    "more-minced-pork",
    "more-shrimp",
    "more-vegetables",
    "no-coriander",
    "no-fat",
    "no-pepper",
    "no-skin",
    "no-sugar",
    "sauce-on-the-side",
  ]);
  expect([...loaded].filter((id) => paid.has(id))).toEqual([]);
});

const mores: ReadonlySet<string> = new Set(Object.values(moreOfMeat));

/** How many buttons a dish has, of which one asks for more of the meat that is ordered. */
function buttonsOf({ changes }: DishTaste): number {
  const others = changes.filter((id) => !mores.has(id));
  return others.length + Number(others.length < changes.length);
}
