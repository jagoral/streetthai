import { dishTastes } from "@streetthai/content";
import { expect, test } from "vitest";
import {
  afterPress,
  chosenSays,
  chosenTitle,
  suiting as inOrder,
  suits,
  tasteChoices,
} from "../src/features/food/taste-choice.ts";

const suiting = (...chosen: Parameters<typeof suits>[1]) =>
  Object.keys(dishTastes).filter((slug) => suits(slug, chosen));

test("a press chooses, a second one takes the choice back, and the order of the row stays", () => {
  expect(afterPress([], "not-fried")).toEqual(["not-fried"]);
  expect(afterPress(["not-fried"], "not-spicy")).toEqual(["not-spicy", "not-fried"]);
  expect(afterPress(["not-spicy", "not-fried"], "not-spicy")).toEqual(["not-fried"]);
});

test("spicy and not spicy take each other's place, and the other choice stays", () => {
  expect(afterPress(["not-spicy", "not-fried"], "spicy")).toEqual(["spicy", "not-fried"]);
  expect(afterPress(["spicy", "not-fried"], "not-spicy")).toEqual(["not-spicy", "not-fried"]);
});

test("the choices lead to the checked dishes, and two of them to those that have both", () => {
  expect(suiting()).toHaveLength(31);
  expect(suiting("not-spicy")).toHaveLength(17);
  expect(suiting("spicy")).toHaveLength(9);
  expect(suiting("not-fried")).toHaveLength(16);
  const both = suiting("not-spicy", "not-fried");
  expect(both).toHaveLength(8);
  expect(both).toContain("joke");
  expect(both).not.toContain("pad-thai");
});

test("after Not fried the light dishes stand first and the rich ones last", () => {
  const all = Object.keys(dishTastes).map((slug) => ({ slug }));
  const order = (...chosen: Parameters<typeof suits>[1]) =>
    inOrder(all, chosen).map(({ slug }) => slug);
  expect(order("not-fried").slice(0, 2)).toEqual(["joke", "som-tam"]);
  expect(dishTastes[order("not-fried").at(-1) ?? ""]?.words).toContain("rich");
  expect(order("not-spicy", "not-fried")).toEqual([
    "joke",
    "moo-ping",
    "sticky-rice",
    "gai-yang",
    "sai-krok-isan",
    "mango-sticky-rice",
    "khao-man-gai",
    "khao-kha-moo",
  ]);
  expect(order("spicy", "not-fried")[0]).toBe("som-tam");
});

test("a dish without a known taste stands under no choice", () => {
  expect(suits("a-new-dish", [])).toBe(true);
  for (const { id } of tasteChoices) expect(suits("a-new-dish", [id])).toBe(false);
});

test("the heading names the choices and how many dishes suit", () => {
  expect(chosenTitle(["not-spicy"], 14)).toBe("Not spicy: 14 dishes");
  expect(chosenTitle(["not-spicy", "not-fried"], 1)).toBe("Not spicy and not fried: 1 dish");
});

test("each choice also says what it does not promise", () => {
  expect(chosenSays(["not-spicy"])).toContain("A sauce or chili beside the dish can be spicy.");
  expect(chosenSays(["not-fried"])).toContain("some come with a fried topping");
  expect(chosenSays(["not-spicy", "not-fried"])).toBe(
    "Usually without a chili taste, and the main part is not fried. A sauce or chili beside it can be spicy, and a topping can be fried.",
  );
  expect(chosenSays(["spicy", "not-fried"])).toBe(
    "Usually spicy, and the main part is not fried. A topping can be fried.",
  );
});
