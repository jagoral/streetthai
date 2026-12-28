import type { Dish } from "@streetthai/content";
import { cameFromFood, everyDishSays } from "./every-dish.ts";
import {
  keepsNothing,
  useFoodMemory,
  type FoodMemory,
  type FoodMemoryStore,
} from "./food-memory.ts";
import type { Said, Stays } from "./stays.ts";

/** The quiet line of a dish, as `howItStays` says it. */
export function useHowItStays(
  said: Said,
  store: FoodMemoryStore,
  dish: Pick<Dish, "slug" | "kind">,
): Stays | undefined {
  return howItStays(said, useFoodMemory(store), dish);
}

/**
 * One short sentence on why the order is as it is: what became of the wishes for every dish, or that the order is kept.
 * Before the very first press it says what the buttons do. It speaks of the order, and never of what is in the food.
 */
export function howItStays(
  said: Said,
  memory: FoodMemory,
  dish: Pick<Dish, "slug" | "kind">,
): Stays | undefined {
  const { changes, chosen } = said;
  const ofWishes = everyDishSays(said, memory.everywhere, dish);
  if (ofWishes !== undefined) return ofWishes;
  const says = memory.orders.has(dish.slug)
    ? "Kept for this dish."
    : (cameFromFood(chosen) ??
      (changes.length > 0 && keepsNothing(memory)
        ? "Each button adds a Thai sentence."
        : undefined));
  return says === undefined ? undefined : { says, isMissing: false };
}
