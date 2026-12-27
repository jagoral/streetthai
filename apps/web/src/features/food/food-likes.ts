import { dishTastes, orderChanges, type OrderChangeId } from "@streetthai/content";
import type { DishMeat } from "@streetthai/content/dish-orders";
import { useSyncExternalStore } from "react";
import type { SettingStorage } from "../../lib/device-switch.ts";
import { afterPress, tasteChoices, type TasteChoice } from "./taste-choice.ts";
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

/** Keeps the likes on the device, under the names of what is liked. */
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
      return likesOf((openStorage().getItem(key) ?? "").split(" "));
    } catch {
      return noLikes;
    }
  }

  return {
    get: () => (likes ??= readSaved()),
    set(next) {
      likes = next;
      try {
        openStorage().setItem(key, namesOf(next).join(" "));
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
    ...(isTooHot ? (["less-spicy"] as const) : []),
    ...wishes,
  ];
  return {
    chosen: asks.filter((id) => taste?.changes.includes(id)),
    ...(slug === "pad-kra-pao" && meat !== undefined && { meat }),
  };
}

/** The name of the list, and of the button that opens it. */
export const foodLikesTitle = "What you like";

/** The likes in a few words, such as "not spicy, less oil, pad kra pao with chicken". */
export function likesInWords({ tastes, meat, wishes }: FoodLikes): string {
  return [
    ...tasteChoices.filter(({ id }) => tastes.includes(id)).map(({ name }) => name),
    ...wishes.map((id) => orderChanges[id]),
    ...(meat === undefined ? [] : [`pad kra pao with ${likedMeats[meat]}`]),
  ]
    .join(", ")
    .toLowerCase();
}

/** What an order asks for in place of the usual plate, such as "chicken, less oil". Empty for the usual one. */
export function orderInWords({ chosen, meat }: OrderedPlate): string {
  const other = Object.entries(likedMeats).find(([id]) => id === meat && id !== usualMeat);
  return [...(other === undefined ? [] : [other[1]]), ...chosen.map((id) => orderChanges[id])]
    .join(", ")
    .toLowerCase();
}

const key = "streetthai.food-likes.v1";
const usualMeat = "minced-pork";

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
