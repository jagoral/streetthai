import { useFoodMemory, type FoodMemory, type FoodMemoryStore } from "./food-memory.ts";
import type { DishOrder } from "./use-dish-order.ts";

/** That a changed order stays with its dish, and before the very first press what the buttons do. */
export function useHowItStays(
  { changes, chosen }: Pick<DishOrder, "changes" | "chosen">,
  store: FoodMemoryStore,
  slug: string,
): string | undefined {
  const memory = useFoodMemory(store);
  if (chosen.length > 0 || memory.orders.has(slug)) return "Kept for next time.";
  return changes.length > 0 && keepsNothing(memory)
    ? "Each button adds a Thai sentence."
    : undefined;
}

function keepsNothing({ everywhere, orders }: FoodMemory): boolean {
  return everywhere.length === 0 && orders.size === 0;
}
