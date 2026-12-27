import {
  dishTastes,
  moreOfMeat,
  orderChanges,
  type Dish,
  type OrderChangeId,
} from "@streetthai/content";
import type { DishMeat } from "@streetthai/content/dish-orders";
import { useSyncExternalStore } from "react";
import { tasteChoices, type TasteChoice } from "./taste-choice.ts";
import type { OrderedPlate } from "./use-dish-order.ts";

/**
 * What a Learner can ask for in every dish that has the line. None of them says that something is not in the food:
 * asked for everywhere, "no chili" or "no skin" would sound like a diet, or like an answer to an allergy.
 */
export const everywhereWishes = [
  "less-spicy",
  "less-oil",
  "more-vegetables",
  "less-rice",
  "fewer-noodles",
  "less-sweet",
] as const satisfies readonly OrderChangeId[];

/** What Food keeps for a Learner. Its wishes are what they ask for, and never a promise about what is in a dish. */
export interface FoodMemory {
  /** The taste buttons of Food as they were left. */
  readonly tastes: readonly TasteChoice[];
  /** What they ask for in every dish that has the line. */
  readonly everywhere: readonly OrderChangeId[];
  /** The orders that they changed, by the slug of the dish. */
  readonly orders: ReadonlyMap<string, KeptOrder>;
}

export interface KeptOrder extends OrderedPlate {
  /** Which of its wishes came because they are asked for in every dish. The others were chosen by hand. */
  readonly came?: readonly OrderChangeId[];
}

export const emptyMemory: FoodMemory = { tastes: [], everywhere: [], orders: new Map() };

/** Keeps the Food of one person on the device, in the storage of their area. */
export interface FoodMemoryStore {
  get(): FoodMemory;
  set(memory: FoodMemory): void;
  /** Calls `listener` after each change, until the returned function is called. */
  subscribe(listener: () => void): () => void;
}

type FoodStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/**
 * When the browser blocks storage, it lasts until the app loads again. The key is there only while something is kept,
 * because a key without anything would say that this person already has a Food of their own.
 */
export function createFoodMemory(openStorage: () => FoodStorage): FoodMemoryStore {
  const listeners = new Set<() => void>();
  let memory: FoodMemory | undefined;

  function readSaved(): FoodMemory {
    try {
      return memoryOf((openStorage().getItem(foodMemoryKey) ?? "").split(" "));
    } catch {
      return emptyMemory;
    }
  }

  return {
    get: () => (memory ??= readSaved()),
    set(next) {
      memory = next;
      const names = namesOf(next);
      try {
        const storage = openStorage();
        if (names.length === 0) storage.removeItem(foodMemoryKey);
        else storage.setItem(foodMemoryKey, names.join(" "));
      } catch {
        memory = next;
      }
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** What Food keeps now. The server and the first render know nothing of it. */
export function useFoodMemory(store: FoodMemoryStore): FoodMemory {
  return useSyncExternalStore(store.subscribe, store.get, () => emptyMemory);
}

/** The order of a dish: as the Learner left it, or else with what they ask for in every dish. */
export function plateIn(memory: FoodMemory, slug: string): OrderedPlate {
  const { chosen, meat } = orderIn(memory, slug);
  return meat === undefined ? { chosen } : { chosen, meat };
}

/** What is kept after the order of a dish became `plate`. An order that the dish opens with anyway is not kept. */
export function afterOrder(
  memory: FoodMemory,
  slug: string,
  { chosen, meat }: OrderedPlate,
): FoodMemory {
  const last = orderIn(memory, slug);
  const came = chosen.filter((id) =>
    last.chosen.includes(id) ? last.came?.includes(id) : memory.everywhere.includes(id),
  );
  return keep(memory, slug, { chosen, came, ...(meat !== undefined && { meat }) });
}

/**
 * What is kept after a press on "in every dish" for a wish on the page of `slug`. That dish keeps the order that is in
 * sight. In the others the wish comes, or goes again where it had come this way. Where somebody chose it by hand, it
 * stays, and so does whatever else they changed there.
 */
export function afterEverywhere(memory: FoodMemory, id: OrderChangeId, slug: string): FoodMemory {
  const isOn = memory.everywhere.includes(id);
  const everywhere = everywhereWishes.filter((one) =>
    one === id ? !isOn : memory.everywhere.includes(one),
  );
  const change = (other: string, order: KeptOrder): KeptOrder => {
    const came = order.came ?? [];
    const otherCame = came.filter((one) => one !== id);
    if (other === slug) return { ...order, came: otherCame };
    if (isOn && came.includes(id))
      return { ...order, chosen: order.chosen.filter((one) => one !== id), came: otherCame };
    const comes =
      !isOn && !order.chosen.includes(id) && hasLine(other, id) && !clashes(id, order.chosen);
    return comes ? { ...order, chosen: [...order.chosen, id], came: [...came, id] } : order;
  };
  const orders = new Map(memory.orders).set(slug, orderIn(memory, slug));
  return [...orders].reduce<FoodMemory>(
    (kept, [other, order]) => keep(kept, other, change(other, order)),
    { ...memory, everywhere },
  );
}

function orderIn({ orders, everywhere }: FoodMemory, slug: string): KeptOrder {
  return orders.get(slug) ?? everywhereOrder(slug, everywhere);
}

function keep(memory: FoodMemory, slug: string, { came = [], ...plate }: KeptOrder): FoodMemory {
  const orders = new Map(memory.orders);
  const isByHand = plate.chosen.some((id) => !came.includes(id));
  if (!isByHand && isSamePlate(plate, everywhereOrder(slug, memory.everywhere)))
    orders.delete(slug);
  else orders.set(slug, came.length === 0 ? plate : { ...plate, came });
  return { ...memory, orders };
}

function hasLine(slug: string, id: OrderChangeId): boolean {
  return dishTastes[slug]?.changes.includes(id) === true;
}

/** Whether `id` says something else about the chili than an order does. */
function clashes(id: OrderChangeId, chosen: readonly OrderChangeId[]): boolean {
  const other = insteadOf.get(id);
  return other !== undefined && chosen.includes(other);
}

/**
 * What the Learner asks for in every dish and what is not in this order, such as "less oil". Only what somebody could
 * expect there counts: less oil and less chili in a meal, less rice with rice, and what the dish has a line for.
 */
export function missingHere(
  { slug, kind }: Dish,
  { everywhere }: Pick<FoodMemory, "everywhere">,
  chosen: readonly OrderChangeId[],
): readonly OrderChangeId[] {
  const taste = dishTastes[slug];
  if (taste === undefined) return [];
  const isMeal = meals.has(kind);
  const isExpected: Partial<Record<OrderChangeId, boolean>> = {
    "less-spicy": isMeal || taste.heat !== "not-spicy",
    "less-oil": isMeal || taste.words.some((word) => word.includes("fried")),
    "more-vegetables": kind === "noodles",
    "fewer-noodles": kind === "noodles",
    "less-rice": kind === "rice",
  };
  return everywhere.filter(
    (id) =>
      !chosen.includes(id) &&
      !clashes(id, chosen) &&
      (isExpected[id] === true || hasLine(slug, id)),
  );
}

const meals: ReadonlySet<Dish["kind"]> = new Set(["rice", "noodles", "curries-soups"]);

/** Wishes in a few words, such as "less spicy, less oil". */
export function inWords(wishes: readonly OrderChangeId[]): string {
  return wishes.map((id) => orderChanges[id].toLowerCase()).join(", ");
}

/** What an order asks for in place of the usual plate, such as "chicken, less oil". Empty for the usual one. */
export function orderInWords({ chosen, meat }: OrderedPlate): string {
  const other = meat === undefined || meat === usualMeat ? [] : [meat.replace("-", " ")];
  return [...other, ...(chosen.length === 0 ? [] : [inWords(chosen)])].join(", ");
}

/** Whether two orders say the same, sentence by sentence. In another order they differ, so that no sentence changes its place. */
export function isSamePlate(one: OrderedPlate, other: OrderedPlate): boolean {
  return (
    one.meat === other.meat &&
    one.chosen.length === other.chosen.length &&
    one.chosen.every((id, place) => other.chosen[place] === id)
  );
}

/** Holds what is kept as names: `not-spicy`, `less-oil`, and `pad-kra-pao:beef,fried-egg,~less-oil` for the order of a dish. */
export const foodMemoryKey = "streetthai.food.v1";

/** Wishes that say two different things about the chili, so that one takes the place of the other. */
export const insteadOf: ReadonlyMap<OrderChangeId, OrderChangeId> = new Map([
  ["less-spicy", "no-chili"],
  ["no-chili", "less-spicy"],
]);

/** The meats that somebody can choose. Each of them has a "more". */
const chosenMeats = Object.keys(moreOfMeat).filter(
  (id): id is keyof typeof moreOfMeat => id in moreOfMeat,
);
const usualMeat: DishMeat = "minced-pork";

function everywhereOrder(slug: string, everywhere: readonly OrderChangeId[]): KeptOrder {
  const chosen = everywhere.filter((id) => hasLine(slug, id));
  return { chosen, came: chosen };
}

function namesOf({ tastes, everywhere, orders }: FoodMemory): readonly string[] {
  const kept = [...orders].map(
    ([slug, { chosen, meat, came }]) =>
      `${slug}:${[...(meat === undefined ? [] : [meat]), ...chosen.map((id) => (came?.includes(id) === true ? `${cameMark}${id}` : id))].join(",")}`,
  );
  return [...tastes, ...everywhere, ...kept];
}

/** What is kept under these names. A name that the app does not know any more is left out. */
function memoryOf(names: readonly string[]): FoodMemory {
  const orders = names.flatMap((name) => {
    const [slug = "", order] = name.split(":");
    if (order === undefined || dishTastes[slug] === undefined) return [];
    const marked = order.split(",");
    const asked = marked.map((id) => id.replace(cameMark, ""));
    const meat = chosenMeats.find((id) => asked.includes(id));
    const chosen = asked.flatMap((id) => wishIds.find((wish) => wish === id) ?? []);
    const came = chosen.filter((id) => marked.includes(`${cameMark}${id}`));
    return [
      [
        slug,
        { chosen, ...(meat !== undefined && { meat }), ...(came.length > 0 && { came }) },
      ] as const,
    ];
  });
  return {
    tastes: tasteChoices.map(({ id }) => id).filter((id) => names.includes(id)),
    everywhere: everywhereWishes.filter((id) => names.includes(id)),
    orders: new Map(orders),
  };
}

/** Stands before a wish that came into an order because it is asked for in every dish. */
const cameMark = "~";

const wishIds = Object.keys(orderChanges).filter((id): id is OrderChangeId => id in orderChanges);
