import { useEffect, useState } from "react";
import { plateIn, useFoodMemory, type FoodMemory, type FoodMemoryStore } from "./food-memory.ts";
import type { OrderChangeId } from "@streetthai/content";

/**
 * Says for a moment what it means that a wish is no longer asked for in every dish. It goes after some seconds, or at
 * the next tap.
 */
export function useEndedWish(store: FoodMemoryStore, slug: string): string | undefined {
  const memory = useFoodMemory(store);
  const [last, setLast] = useState(memory.everywhere);
  const [news, setNews] = useState<string | undefined>();
  if (last !== memory.everywhere) {
    const ended = last.find((id) => !memory.everywhere.includes(id));
    setLast(memory.everywhere);
    setNews(ended && whereNow(memory, ended, slug));
  }

  useEffect(() => {
    if (news === undefined) return undefined;
    const end = () => setNews(undefined);
    const timer = setTimeout(end, newsTime);
    window.addEventListener("pointerdown", end);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointerdown", end);
    };
  }, [news]);

  return news;
}

/** "Only in this dish" is said only when it is true: where the wish was chosen by hand, it stays. */
function whereNow(memory: FoodMemory, wish: OrderChangeId, slug: string): string {
  const isElsewhere = [...memory.orders].some(
    ([other, { chosen }]) => other !== slug && chosen.includes(wish),
  );
  if (!plateIn(memory, slug).chosen.includes(wish)) return "No longer in every dish.";
  return isElsewhere ? "No longer in every dish, but still in this one." : "Now only in this dish.";
}

/** Long enough to look up from the box and read nine words, in ms. */
const newsTime = 5000;
