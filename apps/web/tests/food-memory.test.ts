import { expect, test } from "vitest";
import {
  afterOrder,
  createFoodMemory,
  emptyMemory,
  foodMemoryOf,
  orderInWords,
  plateIn,
  type FoodMemory,
} from "../src/features/food/food-memory.ts";
import { createFoodText, foodMemoryKey } from "../src/features/food/food-text.ts";
import { createArea } from "../src/lib/area.ts";
import { enterArea } from "../src/lib/area-owners.ts";
import { mapStorage } from "./map-storage.ts";

const everything: FoodMemory = {
  tastes: ["not-spicy"],
  orders: new Map([
    ["pad-kra-pao", { chosen: ["fried-egg", "less-oil"], meat: "crispy-pork" }],
    ["pad-thai", { chosen: ["no-chili", "less-oil"] }],
  ]),
};

test("the tastes and each order come back when the app loads again", () => {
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
  const kept =
    "sour less-oil no-pork pad-kra-pao:dragon,fried-egg,gold,~less-oil pad-thai: a-lost-dish:less-oil";
  const storage = mapStorage(new Map([[foodMemoryKey, kept]]));
  expect(createFoodMemory(() => storage).get()).toEqual({
    tastes: [],
    orders: new Map([["pad-kra-pao", { chosen: ["fried-egg"] }]]),
  });
});

test("without storage it lasts until the app loads again", () => {
  const store = createFoodMemory(blocked);
  expect(store.get()).toEqual(emptyMemory);
  store.set(everything);
  expect(store.get()).toEqual(everything);
});

test("a change in another tab is kept when this one changes another dish", () => {
  const values = new Map<string, string>();
  const tabs: (() => void)[] = [];
  const openTab = () =>
    foodMemoryOf(
      createFoodText(
        () => mapStorage(values),
        (hear) => tabs.push(() => hear(foodMemoryKey)),
      ),
    );
  const [one, other] = [openTab(), openTab()];
  expect([one.get(), other.get()]).toEqual([emptyMemory, emptyMemory]);
  one.set(afterOrder(one.get(), "pad-thai", { chosen: ["less-oil"] }));
  tabs[1]?.();
  other.set(afterOrder(other.get(), "pad-see-ew", { chosen: ["less-oil"] }));
  tabs[0]?.();
  for (const food of [one, other])
    expect([...food.get().orders.keys()]).toEqual(["pad-thai", "pad-see-ew"]);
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

test("an order belongs to its own dish, and the usual plate is not kept", () => {
  const order = { chosen: ["less-rice", "less-oil"], meat: "beef" } as const;
  const kept = afterOrder(emptyMemory, "pad-kra-pao", order);
  expect(plateIn(kept, "pad-kra-pao")).toEqual(order);
  expect(plateIn(kept, "khao-pad")).toEqual({ chosen: [] });
  expect(afterOrder(kept, "pad-kra-pao", { chosen: [] })).toEqual(emptyMemory);
});

test("the words say what is asked for, and nothing for the usual plate", () => {
  expect(orderInWords({ chosen: ["fried-egg", "less-oil"], meat: "crispy-pork" })).toBe(
    "crispy pork, fried egg, less oil",
  );
  expect(orderInWords({ chosen: ["less-rice"] })).toBe("less rice");
  expect(orderInWords({ chosen: [] })).toBe("");
});

function blocked(): never {
  throw new Error("The browser blocks storage");
}
