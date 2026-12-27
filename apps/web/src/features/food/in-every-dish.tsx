import { orderChanges, type Dish, type OrderChangeId } from "@streetthai/content";
import type { ReactNode } from "react";
import { cn } from "../../lib/utils.ts";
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
  /** The wish whose button or tick box was pressed last on this dish. Its box stays, so that a press can be taken back. */
  readonly pressed: OrderChangeId | undefined;
  /** Hears a press on a tick box, which then stays there. */
  readonly onPress: (id: OrderChangeId) => void;
}

/**
 * Under the wishes of a dish: a tick box for each wish of its order that can be asked for in every dish, what is asked
 * for everywhere and is not in this order, and how long the dish keeps its order. A box stays while its wish does.
 */
export function InEveryDish({ dish, said, store, pressed, onPress }: InEveryDishProps) {
  const memory = useFoodMemory(store);
  const chosen = said.chosen.map(({ id }) => id);
  const offered = everywhereWishes.filter(
    (id) =>
      said.changes.some((change) => change.id === id) &&
      (chosen.includes(id) || memory.everywhere.includes(id) || id === pressed),
  );
  const missing = missingHere(dish, memory, chosen);
  const isChanged = chosen.length > 0 || said.otherMeat !== undefined;
  if (said.changes.length === 0 && missing.length === 0) return null;
  return (
    <div
      data-slot="in-every-dish"
      className="flex min-h-8 flex-col items-center justify-center px-4 pt-1 text-center text-ui-md text-pretty text-[#112d4e]"
    >
      {offered.length > 0 && (
        <div
          role="group"
          aria-labelledby="in-every-dish"
          className="added-word flex flex-wrap items-center justify-center gap-x-1"
        >
          <p id="in-every-dish" className={cn(offered.length > 1 && "max-lg:w-full")}>
            Ask in every dish for:
          </p>
          {offered.map((id) => (
            <EveryDishTick key={id} slug={dish.slug} id={id} store={store} onPress={onPress}>
              {orderChanges[id].toLowerCase()}
            </EveryDishTick>
          ))}
        </div>
      )}
      {missing.length > 0 && <p>Not in this order: {missing.join(", ")}.</p>}
      {isChanged && <p>This order stays until you change it.</p>}
      {!isChanged && offered.length === 0 && missing.length === 0 && (
        <p>Each button adds a Thai sentence.</p>
      )}
    </div>
  );
}

export interface NotInThisOrderProps {
  readonly dish: Dish;
  readonly said: DishOrder;
  readonly store: FoodMemoryStore;
}

/** On the cloth of a phone: what somebody asks for in every dish and what this order does not say. Mostly nothing. */
export function NotInThisOrder({ dish, said, store }: NotInThisOrderProps) {
  const missing = missingHere(
    dish,
    useFoodMemory(store),
    said.chosen.map(({ id }) => id),
  );
  if (missing.length === 0) return null;
  return (
    <p className="px-4 pt-2 text-center text-ui-md text-pretty text-[#112d4e]">
      Not in this order: {missing.join(", ")}.
    </p>
  );
}

export interface EveryDishTickProps {
  readonly slug: string;
  readonly id: OrderChangeId;
  readonly store: FoodMemoryStore;
  readonly onPress?: (id: OrderChangeId) => void;
  readonly className?: string;
  /** What stands beside the box. */
  readonly children: ReactNode;
}

/** A tick box that asks for a wish in every dish that has the sentence, or no longer. */
export function EveryDishTick({
  slug,
  id,
  store,
  onPress,
  className,
  children,
}: EveryDishTickProps) {
  const memory = useFoodMemory(store);
  return (
    <label
      className={cn(
        "relative flex min-h-8 cursor-pointer items-center gap-1.5 px-1.5 font-medium text-[#112d4e] before:absolute before:inset-x-0 before:-inset-y-1.5",
        className,
      )}
    >
      <input
        type="checkbox"
        aria-label={`Ask for ${orderChanges[id].toLowerCase()} in every dish`}
        checked={memory.everywhere.includes(id)}
        onChange={() => {
          onPress?.(id);
          store.set(afterEverywhere(memory, id, slug));
        }}
        className="peer relative size-5.5 appearance-none rounded-md border-2 border-current bg-(--tick-paper,#fff) outline-current checked:bg-current"
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="pointer-events-none absolute left-2.25 z-1 size-4 text-(--tick-paper,#fff) opacity-0 peer-checked:opacity-100"
        fill="none"
        stroke="currentColor"
        strokeWidth={3.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
      <span className="relative">{children}</span>
    </label>
  );
}
