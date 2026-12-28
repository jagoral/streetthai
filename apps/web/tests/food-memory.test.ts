import { dishTastes, orderChanges, type Dish } from "@streetthai/content";
import { expect, test } from "vitest";
import {
  afterEverywhere,
  afterOrder,
  createFoodMemory,
  emptyMemory,
  orderInWords,
  plateIn,
  type FoodMemory,
} from "../src/features/food/food-memory.ts";
import { everywhereWishes } from "../src/features/food/every-dish.ts";
import { howItStays } from "../src/features/food/how-it-stays.ts";
import { foodMemoryKey } from "../src/features/food/food-text.ts";
import { createArea } from "../src/lib/area.ts";
import { enterArea } from "../src/lib/area-owners.ts";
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

test("a wish for every dish brings and takes back only itself, and leaves what was chosen by hand", () => {
  const before = afterOrder(
    afterOrder(emptyMemory, "pad-kra-pao", { chosen: ["less-oil"] }),
    "pad-thai",
    { chosen: ["no-chili"] },
  );
  const on = afterEverywhere(before, "less-oil");
  expect(plateIn(on, "pad-kra-pao").chosen).toEqual(["less-oil"]);
  expect(plateIn(on, "pad-thai").chosen).toEqual(["no-chili", "less-oil"]);
  expect(plateIn(on, "khao-pad").chosen).toEqual(["less-oil"]);
  expect(afterEverywhere(on, "less-oil")).toEqual(before);
});

test("what was asked for in every dish before is still asked for there", () => {
  const kept = "not-spicy less-spicy less-oil pad-kra-pao:beef,fried-egg,~less-oil pad-thai:";
  const values = new Map([[foodMemoryKey, kept]]);
  const memory = createFoodMemory(() => mapStorage(values)).get();
  expect(memory.everywhere).toEqual(["less-spicy", "less-oil"]);
  expect(plateIn(memory, "pad-kra-pao")).toEqual({
    chosen: ["fried-egg", "less-oil"],
    meat: "beef",
  });
  expect(plateIn(memory, "pad-thai").chosen).toEqual([]);
  expect(plateIn(memory, "khao-pad").chosen).toEqual(["less-oil"]);
  expect(plateIn(afterEverywhere(memory, "less-oil"), "pad-kra-pao").chosen).toEqual(["fried-egg"]);
});

test("a wish that was taken out of one dish stays out of it, and in all the others", () => {
  const on = afterEverywhere(emptyMemory, "less-oil");
  const without = afterOrder(on, "pad-thai", { chosen: [] });
  expect(plateIn(without, "pad-thai").chosen).toEqual([]);
  expect(plateIn(afterEverywhere(without, "less-rice"), "pad-thai").chosen).toEqual([]);
  expect(plateIn(without, "pad-see-ew").chosen).toEqual(["less-oil"]);
});

test("the sentences of a dish keep their places when each of them is asked for in every dish", () => {
  const rice = afterOrder(emptyMemory, "pad-kra-pao", { chosen: ["less-rice", "less-oil"] });
  const both = afterEverywhere(afterEverywhere(rice, "less-rice"), "less-oil");
  expect(plateIn(both, "pad-kra-pao").chosen).toEqual(["less-rice", "less-oil"]);
});

test("an order never asks for no chili and for less chili at once", () => {
  const mild = afterOrder(emptyMemory, "som-tam", { chosen: ["no-chili"] });
  const on = afterEverywhere(mild, "less-spicy");
  expect(plateIn(on, "som-tam").chosen).toEqual(["no-chili"]);
});

test("a dish without the sentence says so in one short line, only where somebody could expect the wish", () => {
  expect(says("khao-man-gai", "rice", ["less-oil"])).toBe("Less oil is not in this order.");
  expect(says("khao-man-gai", "rice", ["less-spicy", "less-oil"])).toBe(
    "Not in this order: less spicy, less oil.",
  );
  expect(says("som-tam", "salads-grilled", ["less-sweet"])).toBe(
    "Less sweet is not in this order.",
  );
  expect(says("mango-smoothie", "drinks", ["less-spicy", "less-oil"])).toBeUndefined();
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

/** The quiet line of a dish whose order nobody changed. */
function says(slug: string, kind: Dish["kind"], everywhere: FoodMemory["everywhere"]) {
  return howItStays({ changes: [], chosen: [] }, { ...emptyMemory, everywhere }, { slug, kind })
    ?.says;
}

function blocked(): never {
  throw new Error("The browser blocks storage");
}
