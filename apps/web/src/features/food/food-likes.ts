import { dishTastes, orderChanges, type Dish, type OrderChangeId } from "@streetthai/content";
import type { DishMeat } from "@streetthai/content/dish-orders";
import { useSyncExternalStore } from "react";
import type { SettingStorage } from "../../lib/device-switch.ts";
import { afterPress, chosenName, tasteChoices, type TasteChoice } from "./taste-choice.ts";
import type { OrderedPlate } from "./use-dish-order.ts";

/** The meats that somebody can like, by the names on their buttons. Only Pad kra pao has a choice of meat. */
export const likedMeats = {
  "minced-pork": "Minced pork",
  chicken: "Chicken",
  "crispy-pork": "Crispy pork",
  beef: "Beef",
  shrimp: "Shrimp",
} as const satisfies Partial<Record<DishMeat, string>>;

type LikedMeat = keyof typeof likedMeats;

export const meatIds = [
  "minced-pork",
  "chicken",
  "crispy-pork",
  "beef",
  "shrimp",
] as const satisfies readonly LikedMeat[];

/** What somebody can like to ask for with every dish that has the line. None of them says that something is not in the food. */
export const likedWishes = [
  "fried-egg",
  "less-oil",
  "more-vegetables",
  "less-rice",
  "less-sweet",
] as const satisfies readonly OrderChangeId[];

/** What a Learner likes. It is a wish that Food opens with, and never a promise about what is in a dish. */
export interface FoodLikes {
  readonly tastes: readonly TasteChoice[];
  readonly meat: LikedMeat | undefined;
  readonly wishes: readonly OrderChangeId[];
}

export const noLikes: FoodLikes = { tastes: [], meat: undefined, wishes: [] };

/** Keeps the likes of one person on the device, in the storage of their area, under the names of what is liked. */
export interface FoodLikesStore {
  get(): FoodLikes;
  set(likes: FoodLikes): void;
  /** Calls `listener` after each change, until the returned function is called. */
  subscribe(listener: () => void): () => void;
}

/** When the browser blocks storage, the likes last until the app loads again. */
export function createFoodLikes(openStorage: () => SettingStorage): FoodLikesStore {
  const listeners = new Set<() => void>();
  let likes: FoodLikes | undefined;

  function readSaved(): FoodLikes {
    try {
      return likesOf((openStorage().getItem(foodLikesKey) ?? "").split(" "));
    } catch {
      return noLikes;
    }
  }

  return {
    get: () => (likes ??= readSaved()),
    set(next) {
      likes = next;
      try {
        openStorage().setItem(foodLikesKey, namesOf(next).join(" "));
      } catch {
        likes = next;
      }
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** What the Learner likes now. The server and the first render know nothing of it. */
export function useFoodLikes(store: FoodLikesStore): FoodLikes {
  return useSyncExternalStore(store.subscribe, store.get, () => noLikes);
}

/** The likes after a press on a taste. */
export function afterTaste(likes: FoodLikes, id: TasteChoice): FoodLikes {
  return { ...likes, tastes: afterPress(likes.tastes, id) };
}

/** The likes after a press on a meat, of which only one is liked. */
export function afterMeat(likes: FoodLikes, id: LikedMeat): FoodLikes {
  return { ...likes, meat: likes.meat === id ? undefined : id };
}

/** The likes after a press on something to ask for. */
export function afterWish(likes: FoodLikes, id: OrderChangeId): FoodLikes {
  const isOn = likes.wishes.includes(id);
  return {
    ...likes,
    wishes: likedWishes.filter((one) => (one === id ? !isOn : likes.wishes.includes(one))),
  };
}

export function hasLikes({ tastes, meat, wishes }: FoodLikes): boolean {
  return tastes.length > 0 || meat !== undefined || wishes.length > 0;
}

/**
 * The order that a dish opens with: what somebody likes to ask for, where the dish has a line for it, and the meat on
 * Pad kra pao. Who likes food that is not spicy asks for less chili in a dish that is hot.
 */
export function likedPlate(slug: string, { tastes, meat, wishes }: FoodLikes): OrderedPlate {
  const taste = dishTastes[slug];
  const isTooHot = tastes.includes("not-spicy") && taste?.heat !== "not-spicy";
  const asks: readonly OrderChangeId[] = [
    ...wishes,
    ...(isTooHot ? (["less-spicy"] as const) : []),
  ];
  return {
    chosen: asks.filter((id) => taste?.changes.includes(id)),
    ...(slug === dishWithMeats && meat !== undefined && { meat }),
  };
}

/** How spicy a dish usually is, such as "spicy", when somebody likes food that is not spicy. Else nothing. */
export function hotForLikes(slug: string, { tastes }: FoodLikes): string | undefined {
  const taste = dishTastes[slug];
  if (!tastes.includes("not-spicy") || taste === undefined || taste.heat === "not-spicy") return;
  return taste.words[0];
}

/**
 * What somebody likes and this dish has no line for, such as "chicken" and "less oil". It is empty for sweets and
 * drinks, and says nothing of a fried egg, which nobody expects with every dish.
 */
export function likedWithoutLine(dish: Dish, likes: FoodLikes): readonly string[] {
  const { slug, kind } = dish;
  const taste = dishTastes[slug];
  if (!mealKinds.has(kind) || taste === undefined) return [];
  const { tastes, wishes } = likes;
  const meat = meatWord(likes);
  const asked = wishes.filter(
    (id) => id !== "less-sweet" && id !== "fried-egg" && (id !== "less-rice" || kind === "rice"),
  );
  const isTooHot = tastes.includes("not-spicy") && taste.heat !== "not-spicy";
  return [
    ...(meat === undefined || usuallyHas(dish, meat) ? [] : [meat]),
    ...[...asked, ...(isTooHot ? (["less-spicy"] as const) : [])]
      .filter((id) => !taste.changes.includes(id))
      .map((id) => orderChanges[id].toLowerCase()),
  ];
}

/** The same dishes, but first those that usually have the meat that somebody likes. None is left out. */
export function likedMeatFirst(dishes: readonly Dish[], likes: FoodLikes): readonly Dish[] {
  const meat = meatWord(likes);
  if (meat === undefined) return dishes;
  return dishes.toSorted(
    (one, other) => Number(usuallyHas(other, meat)) - Number(usuallyHas(one, meat)),
  );
}

/** Says what the liked meat does: dishes that usually have it stand first, or Pad kra pao alone opens with it. */
export function meatFirstSays(dishes: readonly Dish[], likes: FoodLikes): string | undefined {
  const meat = meatWord(likes);
  if (meat === undefined) return undefined;
  const others = dishes.filter(({ slug }) => slug !== dishWithMeats);
  if (!others.some((dish) => usuallyHas(dish, meat))) return `Pad kra pao opens with ${meat}.`;
  return `Dishes that usually have ${meat} come first.`;
}

/** Says that the list shows something else than the liked tastes, and only for now. */
export function forNowSays(
  picked: readonly TasteChoice[] | undefined,
  { tastes }: FoodLikes,
): string | undefined {
  if (picked === undefined || tastes.length === 0 || picked.join() === tastes.join()) return;
  const shown = picked.length === 0 ? "all" : chosenName(picked).toLowerCase();
  return `Showing ${shown} dishes for now.`;
}

/** The name of the list, and of the button that opens it. */
export const foodLikesTitle = "What you like";

/** The likes in a few words, such as "not spicy, chicken, less oil". */
export function likesInWords({ tastes, meat, wishes }: FoodLikes): string {
  return [
    ...tasteChoices.filter(({ id }) => tastes.includes(id)).map(({ name }) => name),
    ...(meat === undefined ? [] : [likedMeats[meat]]),
    ...wishes.map((id) => orderChanges[id]),
  ]
    .join(", ")
    .toLowerCase();
}

/**
 * The orders that were changed by hand, after new likes. What somebody changed in an order stays, and the new likes
 * change only the rest. An order that is now the liked one is left out.
 */
export function ordersAfterLikes(
  orders: ReadonlyMap<string, OrderedPlate>,
  before: FoodLikes,
  next: FoodLikes,
): ReadonlyMap<string, OrderedPlate> {
  return new Map(
    [...orders].flatMap(([slug, order]) => {
      const liked = likedPlate(slug, next);
      const changed = plateAfterLikes(order, likedPlate(slug, before), liked);
      return isSamePlate(changed, liked) ? [] : [[slug, changed] as const];
    }),
  );
}

/** Whether two orders ask for the same, in whatever order it was chosen. */
export function isSamePlate(one: OrderedPlate, other: OrderedPlate): boolean {
  return (
    one.meat === other.meat &&
    one.chosen.length === other.chosen.length &&
    one.chosen.every((id) => other.chosen.includes(id))
  );
}

/** What Food shows after new likes: what was chosen by hand stays, until the liked tastes themselves change. */
export function choiceAfterLikes(
  picked: readonly TasteChoice[] | undefined,
  before: FoodLikes,
  next: FoodLikes,
): readonly TasteChoice[] | undefined {
  return before.tastes.join(" ") === next.tastes.join(" ") ? picked : undefined;
}

/** What an order asks for in place of the usual plate, such as "chicken, less oil". Empty for the usual one. */
export function orderInWords({ chosen, meat }: OrderedPlate): string {
  const other = Object.entries(likedMeats).find(([id]) => id === meat && id !== usualMeat);
  return [...(other === undefined ? [] : [other[1]]), ...chosen.map((id) => orderChanges[id])]
    .join(", ")
    .toLowerCase();
}

/** Holds the names of what is liked, such as `not-spicy less-oil chicken`. */
export const foodLikesKey = "streetthai.food-likes.v1";

/** The one dish that can be ordered with another meat. */
export const dishWithMeats = "pad-kra-pao";

const usualMeat = "minced-pork";
const mealKinds: ReadonlySet<string> = new Set([
  "rice",
  "noodles",
  "curries-soups",
  "grilled-salads",
]);

/** How the descriptions of the dishes name a meat. */
const meatWords = {
  "minced-pork": "pork",
  chicken: "chicken",
  "crispy-pork": "pork",
  beef: "beef",
  shrimp: "shrimp",
} as const satisfies Record<LikedMeat, string>;

function meatWord({ meat }: FoodLikes): string | undefined {
  return meat === undefined ? undefined : meatWords[meat];
}

function plateAfterLikes(
  order: OrderedPlate,
  before: OrderedPlate,
  next: OrderedPlate,
): OrderedPlate {
  const added = order.chosen.filter((id) => !before.chosen.includes(id));
  const removed = before.chosen.filter((id) => !order.chosen.includes(id));
  const liked = next.chosen.filter(
    (id) =>
      !removed.includes(id) &&
      !added.includes(id) &&
      !(id === "less-spicy" && added.includes("no-chili")),
  );
  return {
    chosen: [...liked, ...added],
    meat: order.meat === before.meat ? next.meat : order.meat,
  };
}

/** Whether the description of a dish names the meat. Pad kra pao can have each of them. */
function usuallyHas({ slug, description }: Dish, meat: string): boolean {
  return slug === dishWithMeats || description.split(/\W+/u).includes(meat);
}

function namesOf({ tastes, meat, wishes }: FoodLikes): readonly string[] {
  return [...tastes, ...(meat === undefined ? [] : [meat]), ...wishes];
}

/** The likes with these names. A name that the app does not know any more is left out. */
function likesOf(names: readonly string[]): FoodLikes {
  return {
    tastes: tasteChoices.map(({ id }) => id).filter((id) => names.includes(id)),
    meat: meatIds.find((id) => names.includes(id)),
    wishes: likedWishes.filter((id) => names.includes(id)),
  };
}
