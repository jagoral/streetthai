import { dishTastes, moreOfMeat, orderChanges, type OrderChangeId } from "@streetthai/content";
import type { DishMeat } from "@streetthai/content/dish-orders";
import { useSyncExternalStore } from "react";
import { createFoodText, type FoodStorage, type FoodText } from "./food-text.ts";
import { tasteChoices, type TasteChoice } from "./taste-choice.ts";
import type { OrderedPlate } from "./ordered-plate.ts";

/** What Food keeps for a Learner. Its wishes are what they ask for, and never a promise about what is in a dish. */
export interface FoodMemory {
  /** The taste buttons of Food as they were left. */
  readonly tastes: readonly TasteChoice[];
  /** The orders that they changed, by the slug of the dish. */
  readonly orders: ReadonlyMap<string, OrderedPlate>;
}

export const emptyMemory: FoodMemory = { tastes: [], orders: new Map() };

/** Keeps the Food of one person on the device, in the storage of their area. */
export interface FoodMemoryStore {
  get(): FoodMemory;
  set(memory: FoodMemory): void;
  /** Calls `listener` after each change, until the returned function is called. */
  subscribe(listener: () => void): () => void;
}

/** A Food of its own in this storage. The app itself uses `foodMemoryOf`. */
export function createFoodMemory(openStorage: () => FoodStorage): FoodMemoryStore {
  return foodMemoryOf(createFoodText(openStorage));
}

/** What the kept text means. The same text always gives the same store, so that every page of Food sees each change. */
export function foodMemoryOf(text: FoodText): FoodMemoryStore {
  const known = stores.get(text);
  if (known !== undefined) return known;
  let read = "";
  let memory = emptyMemory;
  const store: FoodMemoryStore = {
    get() {
      const now = text.get();
      if (now !== read) [read, memory] = [now, memoryOf(now.split(" "))];
      return memory;
    },
    set: (next) => text.set(namesOf(next).join(" ")),
    subscribe: text.subscribe,
  };
  stores.set(text, store);
  return store;
}

/** What Food keeps now. The server and the first render know nothing of it. */
export function useFoodMemory(store: FoodMemoryStore): FoodMemory {
  return useSyncExternalStore(store.subscribe, store.get, () => emptyMemory);
}

/** Whether somebody has not asked for anything yet, in any dish. */
export function keepsNothing({ orders }: FoodMemory): boolean {
  return orders.size === 0;
}

/** The order of a dish as the Learner left it. */
export function plateIn({ orders }: FoodMemory, slug: string): OrderedPlate {
  return orders.get(slug) ?? usualPlate;
}

/** What is kept after the order of a dish became `plate`. The usual plate is not kept, because the dish opens with it. */
export function afterOrder(
  memory: FoodMemory,
  slug: string,
  { chosen, meat }: OrderedPlate,
): FoodMemory {
  const orders = new Map(memory.orders);
  if (chosen.length === 0 && meat === undefined) orders.delete(slug);
  else orders.set(slug, meat === undefined ? { chosen } : { chosen, meat });
  return { ...memory, orders };
}

/** What an order asks for in place of the usual plate, such as "chicken, less oil". Empty for the usual one. */
export function orderInWords({ chosen, meat }: OrderedPlate): string {
  const other = meat === undefined || meat === usualMeat ? [] : [meat.replace("-", " ")];
  return [...other, ...chosen.map((id) => orderChanges[id].toLowerCase())].join(", ");
}

/** The meats that somebody can choose. Each of them has a "more". */
const chosenMeats = Object.keys(moreOfMeat).filter(
  (id): id is keyof typeof moreOfMeat => id in moreOfMeat,
);
const usualMeat: DishMeat = "minced-pork";

/** Names such as `not-spicy`, and `pad-kra-pao:beef,fried-egg,less-oil` for the order of a dish. */
function namesOf({ tastes, orders }: FoodMemory): readonly string[] {
  const kept = [...orders].map(
    ([slug, { chosen, meat }]) =>
      `${slug}:${[...(meat === undefined ? [] : [meat]), ...chosen].join(",")}`,
  );
  return [...tastes, ...kept];
}

/** What is kept under these names. A name that the app does not know any more is left out. */
function memoryOf(names: readonly string[]): FoodMemory {
  const tastes = tasteChoices.map(({ id }) => id).filter((id) => names.includes(id));
  return names.reduce<FoodMemory>(
    (memory, name) => {
      const [slug = "", order] = name.split(":");
      if (order === undefined || dishTastes[slug] === undefined) return memory;
      const asked = order.split(",");
      const meat = chosenMeats.find((id) => asked.includes(id));
      const chosen = asked.flatMap((id) => wishIds.find((wish) => wish === id) ?? []);
      return afterOrder(memory, slug, { chosen, meat });
    },
    { ...emptyMemory, tastes },
  );
}

const usualPlate: OrderedPlate = { chosen: [] };

const wishIds = Object.keys(orderChanges).filter((id): id is OrderChangeId => id in orderChanges);

const stores = new WeakMap<FoodText, FoodMemoryStore>();
