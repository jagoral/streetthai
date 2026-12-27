import { dishTastes, orderChanges } from "@streetthai/content";
import { expect, test } from "vitest";
import {
  afterMeat,
  afterTaste,
  afterWish,
  createFoodLikes,
  hasLikes,
  likedMeats,
  likedPlate,
  likedWishes,
  likesInWords,
  noLikes,
  orderInWords,
  type FoodLikes,
} from "../src/features/food/food-likes.ts";
import { mapStorage } from "./map-storage.ts";

const mildChicken: FoodLikes = {
  tastes: ["not-spicy"],
  meat: "chicken",
  wishes: ["fried-egg", "less-oil"],
};

test("likes are kept on the device and come back when the app loads again", () => {
  const storage = mapStorage();
  createFoodLikes(() => storage).set(mildChicken);
  expect(createFoodLikes(() => storage).get()).toEqual(mildChicken);
  createFoodLikes(() => storage).set(noLikes);
  expect(createFoodLikes(() => storage).get()).toEqual(noLikes);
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
  expect(likesInWords(mildChicken)).toBe(
    "not spicy, fried egg, less oil, pad kra pao with chicken",
  );
  expect(orderInWords(likedPlate("pad-kra-pao", mildChicken))).toBe(
    "chicken, less spicy, fried egg",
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
