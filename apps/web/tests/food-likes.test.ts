import { dishTastes, orderChanges } from "@streetthai/content";
import { expect, test } from "vitest";
import {
  afterMeat,
  afterTaste,
  afterWish,
  choiceAfterLikes,
  createFoodLikes,
  forNowSays,
  foodLikesKey,
  hasLikes,
  likedMeatFirst,
  likedMeats,
  likedPlate,
  likedWishes,
  likedWithoutLine,
  likesInWords,
  meatFirstSays,
  noLikes,
  hotForLikes,
  ordersAfterLikes,
  orderInWords,
  type FoodLikes,
} from "../src/features/food/food-likes.ts";
import { dishGroups } from "../src/features/food/dish-groups.ts";
import { createArea } from "../src/lib/area.ts";
import { enterArea } from "../src/lib/area-owners.ts";
import { todaysCatalog, todaysDish } from "./dish-content.ts";
import { mapStorage } from "./map-storage.ts";

const dishes = await Promise.all(
  ["khao-pad", "khao-man-gai", "pad-kra-pao", "thai-iced-tea"].map(todaysDish),
);

const mildChicken: FoodLikes = {
  tastes: ["not-spicy"],
  meat: "chicken",
  wishes: ["fried-egg", "less-oil"],
};

test("dishes that usually have the liked meat come first, and none is left out", () => {
  const sorted = likedMeatFirst(dishes, mildChicken).map(({ slug }) => slug);
  expect(sorted).toEqual(["khao-man-gai", "pad-kra-pao", "khao-pad", "thai-iced-tea"]);
  expect(likedMeatFirst(dishes, noLikes)).toEqual(dishes);
  expect(meatFirstSays(dishes, mildChicken)).toBe("Dishes that usually have chicken come first.");
  expect(meatFirstSays(dishes, { ...noLikes, meat: "beef" })).toBe("Pad kra pao opens with beef.");
});

test.each([
  ["minced-pork", /\bpork\b/iu],
  ["chicken", /\bchicken\b/iu],
  ["crispy-pork", /\bpork\b/iu],
  ["beef", /\bbeef\b/iu],
  ["shrimp", /\bshrimp\b/iu],
] as const)(
  "with %s only dishes whose description names it move up, inside their kind, and Pad kra pao stays first",
  async (meat, named) => {
    const all = await todaysCatalog.listDishes();
    const groups = dishGroups(likedMeatFirst(all, { ...noLikes, meat }));
    expect(groups.map(({ kind }) => kind)).toEqual(dishGroups(all).map(({ kind }) => kind));
    expect(groups[0]?.star.slug).toBe("pad-kra-pao");
    for (const { kind, star, others } of groups) {
      const usual = all.filter((dish) => dish.kind === kind && dish.slug !== "pad-kra-pao");
      const has = usual.filter(({ description }) => named.test(description));
      const rest = usual.filter((dish) => !has.includes(dish));
      const shown = [star, ...others].filter(({ slug }) => slug !== "pad-kra-pao");
      expect(shown).toEqual([...has, ...rest]);
    }
  },
);

test("a dish names what somebody likes and it has no line for, but a drink does not", () => {
  const missing = dishes.map((dish) => [dish.slug, likedWithoutLine(dish, mildChicken)]);
  expect(Object.fromEntries(missing)).toEqual({
    "khao-pad": ["chicken"],
    "khao-man-gai": ["less oil"],
    "pad-kra-pao": ["less oil"],
    "thai-iced-tea": [],
  });
});

test("new likes keep what was changed by hand in an order, and change the rest", () => {
  const before: FoodLikes = { tastes: ["not-spicy"], meat: "chicken", wishes: ["fried-egg"] };
  const orders = new Map([["pad-kra-pao", { chosen: ["less-spicy"], meat: "chicken" } as const]]);
  const after = (next: FoodLikes) => ordersAfterLikes(orders, before, next).get("pad-kra-pao");
  expect(after({ ...before, wishes: ["fried-egg", "less-oil"] })?.chosen).toEqual(["less-spicy"]);
  expect(after({ ...before, meat: "beef" })).toEqual({ chosen: ["less-spicy"], meat: "beef" });
  expect(after({ ...before, tastes: [] })).toEqual({ chosen: [], meat: "chicken" });
  expect(after({ ...before, wishes: [] })).toBeUndefined();
});

test("an order never asks for no chili and for less chili at once", () => {
  const orders = new Map([["som-tam", { chosen: ["no-chili"] } as const]]);
  const after = ordersAfterLikes(orders, noLikes, { ...noLikes, tastes: ["not-spicy"] });
  expect(after.get("som-tam")?.chosen).toEqual(["no-chili"]);
});

test("a hot dish says so to who likes food that is not spicy, and to nobody else", () => {
  expect(hotForLikes("pad-kra-pao", mildChicken)).toBe("spicy");
  expect(hotForLikes("khao-soi", mildChicken)).toBe("a little spicy");
  expect(hotForLikes("khao-pad", mildChicken)).toBeUndefined();
  expect(hotForLikes("pad-kra-pao", { ...mildChicken, tastes: [] })).toBeUndefined();
});

test("Food says when it shows something else than the liked tastes", () => {
  expect(forNowSays([], mildChicken)).toBe("Showing all dishes for now.");
  expect(forNowSays(["spicy"], mildChicken)).toBe("Showing spicy dishes for now.");
  expect(forNowSays(["not-spicy"], mildChicken)).toBeUndefined();
  expect(forNowSays(undefined, mildChicken)).toBeUndefined();
  expect(forNowSays([], noLikes)).toBeUndefined();
});

test("what was chosen by hand stays until the liked tastes change", () => {
  expect(choiceAfterLikes([], mildChicken, { ...mildChicken, wishes: [] })).toEqual([]);
  expect(choiceAfterLikes([], mildChicken, afterTaste(mildChicken, "spicy"))).toBeUndefined();
});

test("likes are kept on the device and come back when the app loads again", () => {
  const storage = mapStorage();
  createFoodLikes(() => storage).set(mildChicken);
  expect(createFoodLikes(() => storage).get()).toEqual(mildChicken);
  createFoodLikes(() => storage).set(noLikes);
  expect(createFoodLikes(() => storage).get()).toEqual(noLikes);
});

test("a second account on the same device starts without likes, and the first one finds its own again", async () => {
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
  const likesNow = () => createFoodLikes(createArea(openAll).openStorage);

  await signIn("ann");
  likesNow().set(mildChicken);
  await signIn("ben");
  expect(likesNow().get()).toEqual(noLikes);
  likesNow().set({ ...noLikes, meat: "beef" });
  await signIn("ann");
  expect(likesNow().get()).toEqual(mildChicken);
  expect([...values.keys()].filter((key) => key.endsWith(foodLikesKey))).toHaveLength(2);
});

test("a name that the app does not know is left out", () => {
  const storage = mapStorage(new Map([["streetthai.food-likes.v1", "no-pork less-oil duck"]]));
  expect(createFoodLikes(() => storage).get()).toEqual({ ...noLikes, wishes: ["less-oil"] });
});

test("without storage the likes last until the app loads again", () => {
  const store = createFoodLikes(blocked);
  expect(store.get()).toEqual(noLikes);
  store.set(mildChicken);
  expect(store.get()).toEqual(mildChicken);
});

test("a second press takes a like back, one meat replaces another, and spicy replaces not spicy", () => {
  expect(afterMeat(mildChicken, "chicken").meat).toBeUndefined();
  expect(afterMeat(mildChicken, "beef").meat).toBe("beef");
  expect(afterWish(mildChicken, "less-oil").wishes).toEqual(["fried-egg"]);
  expect(afterWish(noLikes, "less-oil").wishes).toEqual(["less-oil"]);
  expect(afterTaste(mildChicken, "spicy").tastes).toEqual(["spicy"]);
  expect([hasLikes(mildChicken), hasLikes(noLikes)]).toEqual([true, false]);
});

test("a dish opens only with what it has a line for, and the meat counts for Pad kra pao alone", () => {
  const everything: FoodLikes = { tastes: ["not-spicy"], meat: "shrimp", wishes: likedWishes };
  for (const [slug, { changes, heat }] of Object.entries(dishTastes)) {
    const { chosen, meat } = likedPlate(slug, everything);
    expect({ slug, meat, extra: chosen.filter((id) => !changes.includes(id)) }).toEqual({
      slug,
      meat: slug === "pad-kra-pao" ? "shrimp" : undefined,
      extra: [],
    });
    expect(chosen.includes("less-spicy")).toBe(
      heat !== "not-spicy" && changes.includes("less-spicy"),
    );
  }
});

test("who likes spicy food never asks for less chili", () => {
  for (const slug of Object.keys(dishTastes))
    expect(likedPlate(slug, { ...mildChicken, tastes: ["spicy"] }).chosen).not.toContain(
      "less-spicy",
    );
});

test("without likes every dish opens with its usual plate", () => {
  for (const slug of Object.keys(dishTastes))
    expect(likedPlate(slug, noLikes)).toEqual({ chosen: [] });
});

test("the words say what is asked for, and nothing for the usual plate", () => {
  expect(likesInWords(mildChicken)).toBe("not spicy, chicken, fried egg, less oil");
  expect(orderInWords(likedPlate("pad-kra-pao", mildChicken))).toBe(
    "chicken, fried egg, less spicy",
  );
  expect(orderInWords({ chosen: [], meat: "minced-pork" })).toBe("");
});

test("nothing that somebody can like says that something is not in the food", () => {
  const names = [...Object.values(likedMeats), ...likedWishes.map((id) => orderChanges[id])];
  expect(names.filter((name) => /\b(no|not|without|free|never)\b/iu.test(name))).toEqual([]);
});

function blocked(): never {
  throw new Error("The browser blocks storage");
}
