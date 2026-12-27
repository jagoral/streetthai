import { orderChanges, type Dish, type OrderChangeId } from "@streetthai/content";
import { useState, type ReactNode } from "react";
import { cn } from "../../lib/utils.ts";
import {
  afterEverywhere,
  everywhereWishes,
  missingHere,
  useFoodMemory,
  type FoodMemory,
  type FoodMemoryStore,
} from "./food-memory.ts";
import { mildSentence } from "./taste-line.tsx";
import { useEndedWish } from "./use-ended-wish.ts";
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
 * Under the wishes of a dish on a desktop: a tick box for each wish of its order that can be asked for in every dish,
 * and how long the dish keeps its order. A box stays while its wish does.
 */
export function InEveryDish({ dish, said, store, pressed, onPress }: InEveryDishProps) {
  const memory = useFoodMemory(store);
  const chosen = said.chosen.map(({ id }) => id);
  const { turnedOff } = missingIn(dish, said, memory);
  const offered = everywhereWishes.filter(
    (id) =>
      said.changes.some((change) => change.id === id) &&
      !turnedOff.includes(id) &&
      (chosen.includes(id) || memory.everywhere.includes(id) || id === pressed),
  );
  const news = useEndedWish(store, dish.slug);
  const stays = useHowItStays(said, store, dish.slug);
  if (said.changes.length === 0) return null;
  return (
    <div
      data-slot="in-every-dish"
      className="flex min-h-23 flex-col items-center px-4 pt-1 text-center text-ui-md text-pretty text-[#112d4e]"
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
      <p aria-live="polite">{news}</p>
      {news === undefined && stays !== undefined && <p>{stays}</p>}
    </div>
  );
}

/**
 * What the buttons do, and after the first press that the order stays. Both are for somebody who has never used them:
 * nothing once Food keeps something when the dish opens. Give the component the dish as its key.
 */
export function useHowItStays(
  said: DishOrder,
  store: FoodMemoryStore,
  slug: string,
): string | undefined {
  const memory = useFoodMemory(store);
  const [isFirst] = useState(() => keepsNothing(store.get()));
  if (isFirst && (said.chosen.length > 0 || memory.orders.has(slug)))
    return "This order stays until you change it.";
  return said.changes.length > 0 && keepsNothing(memory)
    ? "Each button adds a Thai sentence."
    : undefined;
}

function keepsNothing({ everywhere, orders }: FoodMemory): boolean {
  return everywhere.length === 0 && orders.size === 0;
}

export interface NotInThisOrderProps {
  readonly dish: Dish;
  readonly said: DishOrder;
  readonly store: FoodMemoryStore;
}

/**
 * At the end of the slip: what somebody asks for in every dish, but not in this order, and why. A wish that
 * was turned off here keeps its tick box, so that it can be ended in every dish from here too. The box then stays
 * empty until the Learner leaves the dish or asks for the wish here again, so that a press can be taken back.
 */
export function NotInThisOrder({ dish, said, store }: NotInThisOrderProps) {
  const { without, turnedOff } = missingIn(dish, said, useFoodMemory(store));
  const [pressed, setPressed] = useState<readonly OrderChangeId[]>([]);
  const isInOrder = (id: OrderChangeId) => said.chosen.some((change) => change.id === id);
  if (pressed.some(isInOrder)) setPressed(pressed.filter((id) => !isInOrder(id)));
  const offHere = everywhereWishes.filter(
    (id) => turnedOff.includes(id) || (pressed.includes(id) && !isInOrder(id)),
  );
  if (without.length + offHere.length === 0) return null;
  return (
    <div
      data-slot="not-in-this-order"
      className="mt-3 flex flex-col gap-1 border-t-2 border-dashed border-border pt-2.5 text-ui-md text-pretty text-muted-foreground"
    >
      {whyWithout(dish.slug, without).map((sentence) => (
        <p key={sentence}>{sentence}</p>
      ))}
      {offHere.map((id) => (
        <EveryDishTick
          key={id}
          slug={dish.slug}
          id={id}
          store={store}
          isOffHere
          onPress={(one) => setPressed((last) => [...last.filter((other) => other !== one), one])}
          className={cn(slipTickClassName, "-my-1 self-start pl-0")}
        >
          {orderChanges[id]} in every other dish
        </EveryDishTick>
      ))}
    </div>
  );
}

export interface InEveryDishTooProps {
  readonly slug: string;
  readonly id: OrderChangeId;
  readonly store: FoodMemoryStore;
}

/** On the slip, beside a line that can be asked for in every dish: the tick box for it. */
export function InEveryDishToo({ slug, id, store }: InEveryDishTooProps) {
  return (
    <EveryDishTick
      slug={slug}
      id={id}
      store={store}
      className={cn(
        slipTickClassName,
        "-my-2 ml-auto pr-0 max-[389px]:gap-1 max-[389px]:pl-0.5 max-[389px]:text-ui-sm",
      )}
    >
      In every dish
    </EveryDishTick>
  );
}

export interface EveryDishTickProps {
  readonly slug: string;
  readonly id: OrderChangeId;
  readonly store: FoodMemoryStore;
  readonly onPress?: (id: OrderChangeId) => void;
  /** Whether the Learner turned the wish off in this dish, so that it counts for the others. */
  readonly isOffHere?: boolean;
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
  isOffHere = false,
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
        aria-label={`Ask for ${orderChanges[id].toLowerCase()} ${isOffHere ? "in every other dish" : "in every dish"}`}
        checked={memory.everywhere.includes(id)}
        onChange={() => {
          onPress?.(id);
          store.set(afterEverywhere(memory, id, slug));
        }}
        className="peer relative size-5.5 shrink-0 appearance-none rounded-md border-2 border-current bg-(--tick-paper,#fff) outline-current checked:bg-current"
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="pointer-events-none absolute z-1 ml-0.75 size-4 text-(--tick-paper,#fff) opacity-0 peer-checked:opacity-100"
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

interface MissingWishes {
  /** What this dish has no sentence for. */
  readonly without: readonly OrderChangeId[];
  /** What the Learner took out of this dish. */
  readonly turnedOff: readonly OrderChangeId[];
}

function missingIn(dish: Dish, said: DishOrder, memory: FoodMemory): MissingWishes {
  const missing = missingHere(
    dish,
    memory,
    said.chosen.map(({ id }) => id),
  );
  const hasSentence = (id: OrderChangeId) => said.changes.some((change) => change.id === id);
  return {
    without: missing.filter((id) => !hasSentence(id)),
    turnedOff: missing.filter(hasSentence),
  };
}

/**
 * Says whose wishes they are and why they are not in the order: that the dish is not spicy anyway, or that there is no
 * sentence, and never that a cook cannot do it.
 */
function whyWithout(slug: string, wishes: readonly OrderChangeId[]): readonly string[] {
  const mild = wishes.includes("less-spicy") ? mildSentence(slug) : undefined;
  const others = mild === undefined ? wishes : wishes.filter((id) => id !== "less-spicy");
  const them = others.length === 1 ? "it" : "them";
  return [
    ...(mild === undefined ? [] : [`${askedFor(["less-spicy"])} ${mild}`]),
    ...(others.length === 0
      ? []
      : [`${askedFor(others)} We have no sentence for ${them} with this dish.`]),
  ];
}

function askedFor(wishes: readonly OrderChangeId[]): string {
  return `You ask for ${quoted(wishes)} in every dish.`;
}

const slipTickClassName =
  "min-h-11 [--tick-paper:var(--card)] text-ui-md text-card-foreground before:hidden";

function quoted(wishes: readonly OrderChangeId[]): string {
  return new Intl.ListFormat("en").format(wishes.map((id) => `“${orderChanges[id]}”`));
}
