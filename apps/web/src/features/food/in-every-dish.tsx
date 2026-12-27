import { orderChanges, type Dish, type OrderChangeId } from "@streetthai/content";
import {
  afterEverywhere,
  everywhereWishes,
  missingHere,
  useFoodMemory,
  type FoodMemoryStore,
} from "./food-memory.ts";
import type { DishOrder } from "./use-dish-order.ts";

export interface InEveryDishProps {
  readonly dish: Dish;
  readonly said: DishOrder;
  readonly store: FoodMemoryStore;
  /** The wish that was pressed last on this dish. */
  readonly pressed: OrderChangeId | undefined;
  /** Hears a press on a tick box, which then stays there. */
  readonly onPress: (id: OrderChangeId) => void;
}

/**
 * Under the wishes of a dish: a tick box that asks for the last one in every dish, one for each wish that is already
 * asked for everywhere, and what of these is not in this order.
 */
export function InEveryDish({ dish, said, store, pressed, onPress }: InEveryDishProps) {
  const memory = useFoodMemory(store);
  const chosen = said.chosen.map(({ id }) => id);
  const asked = everywhereWishes.filter((id) => chosen.includes(id));
  const last = asked.filter((id) => id === pressed);
  const offered = last.length > 0 ? last : asked.filter((id) => memory.everywhere.includes(id));
  const missing = missingHere(dish, memory, chosen);
  if (said.changes.length === 0 && missing.length === 0) return null;
  return (
    <div
      data-slot="in-every-dish"
      className="flex min-h-8 flex-wrap items-center justify-center gap-x-4 px-4 pt-1 text-center text-ui-md text-pretty text-[#112d4e]"
    >
      {offered.map((id) => (
        <label
          key={id}
          className="added-word relative flex min-h-8 cursor-pointer items-center gap-2 font-medium before:absolute before:inset-x-0 before:-inset-y-1.5"
        >
          <input
            type="checkbox"
            checked={memory.everywhere.includes(id)}
            onChange={() => {
              onPress(id);
              store.set(afterEverywhere(memory, id, dish.slug));
            }}
            className="peer relative size-5.5 appearance-none rounded-md border-2 border-[#112d4e] bg-[#fff] outline-[#112d4e] checked:bg-[#112d4e]"
          />
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="pointer-events-none absolute left-0.75 z-1 size-4 text-[#fff] opacity-0 peer-checked:opacity-100"
            fill="none"
            stroke="currentColor"
            strokeWidth={3.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
          <span className="relative">Ask for {orderChanges[id].toLowerCase()} in every dish</span>
        </label>
      ))}
      {missing.length > 0 && <p>Not in this order: {missing.join(", ")}.</p>}
      {offered.length === 0 && missing.length === 0 && <p>Each button adds a Thai sentence.</p>}
    </div>
  );
}
