import { keepsNothing, useFoodMemory, type FoodMemoryStore } from "./food-memory.ts";
import type { DishOrder } from "./use-dish-order.ts";

/**
 * The quiet line of a dish: that its order is kept, or before the very first press what the buttons do. It speaks of the
 * order, and never of what is in the food.
 */
export function useHowItStays(
  { changes }: Pick<DishOrder, "changes">,
  store: FoodMemoryStore,
  slug: string,
): string | undefined {
  const memory = useFoodMemory(store);
  if (memory.orders.has(slug)) return "Kept for this dish.";
  return changes.length > 0 && keepsNothing(memory)
    ? "Each button adds a Thai sentence."
    : undefined;
}
