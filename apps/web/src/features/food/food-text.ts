/** Holds what Food keeps as names. `food-memory.ts` says what they are. */
export const foodMemoryKey = "streetthai.food.v1";

/**
 * The text that Food keeps on the device, in the storage of a person's area. The app holds it from its start, so this
 * file knows nothing of dishes: what the text means loads with the pages of Food.
 */
export interface FoodText {
  get(): string;
  set(text: string): void;
  /** Calls `listener` after each change, until the returned function is called. */
  subscribe(listener: () => void): () => void;
}

/** Calls `hear` when another tab of the same browser changes a key of the storage, or with `null` all of them. */
export type OtherTabs = (hear: (key: string | null) => void) => void;

export type FoodStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/**
 * When the browser blocks storage, it lasts until the app loads again. The key is there only while something is kept,
 * because a key without anything would say that this person already has a Food of their own. A change that
 * `otherTabs` tells of is read again, so that the next one here does not take it back.
 */
export function createFoodText(openStorage: () => FoodStorage, otherTabs?: OtherTabs): FoodText {
  const listeners = new Set<() => void>();
  let text: string | undefined;

  function readSaved(): string {
    try {
      return openStorage().getItem(foodMemoryKey) ?? "";
    } catch {
      return "";
    }
  }

  const tell = () => {
    for (const listener of listeners) listener();
  };
  otherTabs?.((key) => {
    if (key !== null && !key.endsWith(foodMemoryKey)) return;
    text = undefined;
    tell();
  });

  return {
    get: () => (text ??= readSaved()),
    set(next) {
      text = next;
      try {
        const storage = openStorage();
        if (next === "") storage.removeItem(foodMemoryKey);
        else storage.setItem(foodMemoryKey, next);
      } catch {
        text = next;
      }
      tell();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
