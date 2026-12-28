import { orderChanges, type Dish } from "@streetthai/content";
import {
  keepsNothing,
  useFoodMemory,
  withoutSentence,
  type FoodMemory,
  type FoodMemoryStore,
} from "./food-memory.ts";
import type { DishOrder } from "./use-dish-order.ts";

type Said = Pick<DishOrder, "changes" | "chosen">;

/** The quiet line of a dish, as `howItStays` says it. */
export function useHowItStays(
  said: Said,
  store: FoodMemoryStore,
  dish: Pick<Dish, "slug" | "kind">,
): string | undefined {
  return howItStays(said, useFoodMemory(store), dish);
}

/**
 * One short sentence on why the order is as it is: a wish for every dish that this one has no sentence for, one that came
 * from Food, or that the order is kept. Before the very first press it says what the buttons do. It speaks of our
 * sentences, and never of what is in the food.
 */
export function howItStays(
  { changes, chosen }: Said,
  memory: FoodMemory,
  dish: Pick<Dish, "slug" | "kind">,
): string | undefined {
  const [missing, ...more] = withoutSentence(dish, memory.everywhere);
  if (missing !== undefined)
    return more.length > 0
      ? `There is no Thai sentence here for ${more.length + 1} of your wishes.`
      : `There is no Thai sentence for ${orderChanges[missing].toLowerCase()} here.`;
  if (memory.orders.has(dish.slug)) return "Kept for next time.";
  const [first, ...others] = chosen;
  if (first !== undefined)
    return others.length > 0
      ? "These are your wishes for every dish."
      : `${first.name}: your wish for every dish.`;
  return changes.length > 0 && keepsNothing(memory)
    ? "Each button adds a Thai sentence."
    : undefined;
}
