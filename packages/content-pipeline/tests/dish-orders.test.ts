import { expect, test } from "vitest";
import { dishOrders, type DishMeat } from "@streetthai/content";
import { beforeTheMap, libraryItems } from "../index.ts";
import { committed } from "./committed-library.ts";

const items = libraryItems(committed);
const dishes = Object.entries(dishOrders);

/** What the words of a choice mean, and nothing else in the line says it. */
const saidAs: Readonly<Record<DishMeat, readonly string[]>> = {
  "minced-pork": ["minced pork"],
  pork: ["pork"],
  "crispy-pork": ["pork crispy"],
  chicken: ["chicken"],
  beef: ["beef"],
  shrimp: ["shrimp", "shrimp fresh", "chopped shrimp"],
  seafood: ["seafood"],
  duck: ["duck"],
  "salted-fish": ["fish salty"],
  plain: ["plain", ""],
};

test("the choice of a short order is exactly the words of its line that name the meat", () => {
  const wrong = dishes.flatMap(([, { orders }]) =>
    orders.flatMap(({ id, choice }) => {
      const words = lineOf(id)?.wordMeanings ?? [];
      if (choice === undefined) return words.length > 0 ? [] : [id];
      const said = words.slice(choice.from, choice.to).join(" ");
      return choice.to === words.length && saidAs[choice.meat].includes(said) ? [] : [id];
    }),
  );
  expect(wrong).toEqual([]);
});

function lineOf(id: string) {
  const item = items.find(({ brief, topic }) => brief.id === id && topic.id === beforeTheMap);
  const card = item?.card;
  return card !== undefined && "lines" in card ? card.lines.male : undefined;
}
