import { dishTastes, orderChanges } from "@streetthai/content";
import { expect, test } from "vitest";
import {
  afterEverywhere,
  afterOrder,
  createFoodMemory,
  emptyMemory,
  everywhereWishes,
  missingHere,
  orderInWords,
  plateIn,
  type FoodMemory,
} from "../src/features/food/food-memory.ts";
import { foodMemoryKey } from "../src/features/food/food-text.ts";
import { createArea } from "../src/lib/area.ts";
import { enterArea } from "../src/lib/area-owners.ts";
import { todaysDish } from "./dish-content.ts";
import { mapStorage } from "./map-storage.ts";

const everything: FoodMemory = {
  tastes: ["not-spicy"],
  everywhere: ["less-spicy", "less-oil"],
  orders: new Map([
    ["pad-kra-pao", { chosen: ["fried-egg", "less-oil"], meat: "crispy-pork" }],
    ["pad-pak-boong", { chosen: [] }],
    ["pad-thai", { chosen: ["no-chili", "less-oil"], came: ["less-oil"] }],
  ]),
};

test("the tastes, the wishes for every dish and each order come back when the app loads again", () => {
  const storage = mapStorage();
  createFoodMemory(() => storage).set(everything);
  expect(createFoodMemory(() => storage).get()).toEqual(everything);
  createFoodMemory(() => storage).set(emptyMemory);
  expect(createFoodMemory(() => storage).get()).toEqual(emptyMemory);
});

test("the key is there only while something is kept", () => {
  const values = new Map<string, string>();
  const store = createFoodMemory(() => mapStorage(values));
  expect(store.get()).toEqual(emptyMemory);
  expect(values.has(foodMemoryKey)).toBe(false);
  store.set(afterOrder(store.get(), "pad-kra-pao", { chosen: ["less-oil"] }));
  expect(values.has(foodMemoryKey)).toBe(true);
  store.set(afterOrder(store.get(), "pad-kra-pao", { chosen: [] }));
  expect(values.has(foodMemoryKey)).toBe(false);
});

test("a name that the app does not know any more is left out", () => {
  const kept = "sour less-oil no-pork pad-kra-pao:dragon,fried-egg,gold a-lost-dish:less-oil";
  const storage = mapStorage(new Map([[foodMemoryKey, kept]]));
  expect(createFoodMemory(() => storage).get()).toEqual({
    tastes: [],
    everywhere: ["less-oil"],
    orders: new Map([["pad-kra-pao", { chosen: ["fried-egg"] }]]),
  });
});

test("without storage it lasts until the app loads again", () => {
  const store = createFoodMemory(blocked);
  expect(store.get()).toEqual(emptyMemory);
  store.set(everything);
  expect(store.get()).toEqual(everything);
});

test("a second account on the same device starts with nothing, and the first one finds its own again", async () => {
  const values = new Map<string, string>();
  const openAll = () => mapStorage(values);
  let names = 0;
  const signIn = (learnerId: string) =>
    enterArea(
      {
        area: createArea(openAll),
        openAll,
        inTurn: (step) => step(),
        newName: () => `test-${(names += 1)}`,
        loadAnew: () => {},
      },
      { write: () => {} },
      { learnerId, email: learnerId, token: learnerId },
    );
  const now = () => createFoodMemory(createArea(openAll).openStorage);

  await signIn("ann");
  now().set(everything);
  await signIn("ben");
  expect(now().get()).toEqual(emptyMemory);
  now().set({ ...emptyMemory, tastes: ["spicy"] });
  await signIn("ann");
  expect(now().get()).toEqual(everything);
  expect([...values.keys()].filter((key) => key.endsWith(foodMemoryKey))).toHaveLength(2);
});

test("a wish for every dish comes into each dish that has the line, and into no other", () => {
  const all: FoodMemory = { ...emptyMemory, everywhere: everywhereWishes };
  for (const [slug, { changes }] of Object.entries(dishTastes)) {
    expect({ slug, chosen: plateIn(all, slug).chosen }).toEqual({
      slug,
      chosen: everywhereWishes.filter((id) => changes.includes(id)),
    });
    expect(plateIn(emptyMemory, slug)).toEqual({ chosen: [] });
  }
});

test("a wish for every dish leaves the order in sight as it is, and in the others brings only itself", () => {
  const before = afterOrder(
    afterOrder(emptyMemory, "pad-kra-pao", { chosen: ["less-oil"] }),
    "pad-thai",
    { chosen: ["no-chili"] },
  );
  const on = afterEverywhere(before, "less-oil", "pad-kra-pao");
  expect(plateIn(on, "pad-kra-pao").chosen).toEqual(["less-oil"]);
  expect(plateIn(on, "pad-thai").chosen).toEqual(["no-chili", "less-oil"]);
  expect(plateIn(on, "khao-pad").chosen).toEqual(["less-oil"]);
  const off = afterEverywhere(on, "less-oil", "pad-kra-pao");
  expect(plateIn(off, "pad-kra-pao").chosen).toEqual(["less-oil"]);
  expect(plateIn(off, "pad-thai").chosen).toEqual(["no-chili"]);
  expect(plateIn(off, "khao-pad").chosen).toEqual([]);
});

test("a wish that was taken out of one dish stays out of it, and in all the others", () => {
  const on = afterEverywhere(emptyMemory, "less-oil", "khao-pad");
  const without = afterOrder(on, "pad-thai", { chosen: [] });
  expect(plateIn(without, "pad-thai").chosen).toEqual([]);
  expect(plateIn(afterEverywhere(without, "less-rice", "khao-pad"), "pad-thai").chosen).toEqual([]);
  expect(plateIn(without, "pad-see-ew").chosen).toEqual(["less-oil"]);
});

test("the sentences of a dish keep their places when each of them is asked for in every dish", () => {
  const rice = afterOrder(emptyMemory, "pad-kra-pao", { chosen: ["less-rice", "less-oil"] });
  const both = afterEverywhere(
    afterEverywhere(rice, "less-rice", "pad-kra-pao"),
    "less-oil",
    "pad-kra-pao",
  );
  expect(plateIn(both, "pad-kra-pao").chosen).toEqual(["less-rice", "less-oil"]);
});

test("a wish that is no longer asked for in every dish stays where it was chosen by hand", () => {
  const byHand = afterOrder(emptyMemory, "pad-kra-pao", { chosen: ["less-oil"] });
  const on = afterEverywhere(byHand, "less-oil", "pad-kra-pao");
  const off = afterEverywhere(on, "less-oil", "khao-pad");
  expect(plateIn(off, "pad-kra-pao").chosen).toEqual(["less-oil"]);
  expect(plateIn(off, "khao-pad").chosen).toEqual(["less-oil"]);
  expect(plateIn(off, "pad-see-ew").chosen).toEqual([]);
});

test("an order never asks for no chili and for less chili at once", () => {
  const mild = afterOrder(emptyMemory, "som-tam", { chosen: ["no-chili"] });
  const on = afterEverywhere(mild, "less-spicy", "pad-kra-pao");
  expect(plateIn(on, "som-tam").chosen).toEqual(["no-chili"]);
});

test("a dish names each wish for every dish that is not in its order, where somebody could expect it", async () => {
  const all: FoodMemory = { ...emptyMemory, everywhere: everywhereWishes };
  const slugs = ["green-curry", "khao-kai-jiao", "khao-soi", "pad-kra-pao", "mango-smoothie"];
  const missing = await Promise.all(
    slugs.map(async (slug) => [
      slug,
      missingHere(await todaysDish(slug), all, plateIn(all, slug).chosen),
    ]),
  );
  expect(Object.fromEntries(missing)).toEqual({
    "green-curry": ["less-spicy", "less-oil"],
    "khao-kai-jiao": ["less-spicy", "less-oil"],
    "khao-soi": ["less-oil", "more-vegetables", "fewer-noodles"],
    "pad-kra-pao": [],
    "mango-smoothie": [],
  });
  const kraPao = await todaysDish("pad-kra-pao");
  expect(missingHere(kraPao, all, ["less-oil"])).toEqual(["less-spicy", "less-rice"]);
});

test("the words say what is asked for, and nothing for the usual plate", () => {
  expect(orderInWords({ chosen: ["fried-egg", "less-oil"], meat: "crispy-pork" })).toBe(
    "crispy pork, fried egg, less oil",
  );
  expect(orderInWords({ chosen: ["less-rice"] })).toBe("less rice");
  expect(orderInWords({ chosen: [] })).toBe("");
});

test("nothing that is asked for in every dish says that something is not in the food", () => {
  const names = everywhereWishes.map((id) => orderChanges[id]);
  expect(names.filter((name) => /\b(no|not|without|free|never)\b/iu.test(name))).toEqual([]);
});

function blocked(): never {
  throw new Error("The browser blocks storage");
}
