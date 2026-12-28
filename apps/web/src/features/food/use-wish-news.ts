import { useEffect, useState } from "react";
import { plateIn, type FoodMemory, type FoodMemoryStore } from "./food-memory.ts";
import type { OrderChangeId } from "@streetthai/content";

/**
 * Says for a moment what a press on "in every dish" did: that the wish is now asked for in the others too, or no longer. Whoever takes
 * such a wish out of one dish hears that the others keep it.
 * It goes after some seconds, or at the next tap.
 */
export function useWishNews(store: FoodMemoryStore, slug: string): string | undefined {
  const [news, setNews] = useState<string | undefined>();

  useEffect(() => {
    let last = store.get();
    return store.subscribe(() => {
      const memory = store.get();
      const begun = memory.everywhere.find((id) => !last.everywhere.includes(id));
      const ended = last.everywhere.find((id) => !memory.everywhere.includes(id));
      const isLeftOut = memory.everywhere.some(
        (id) =>
          plateIn(last, slug).chosen.includes(id) && !plateIn(memory, slug).chosen.includes(id),
      );
      last = memory;
      if (begun !== undefined) setNews(whereToo(memory, begun, slug));
      else if (ended !== undefined) setNews(whereNow(memory, ended, slug));
      else if (isLeftOut) setNews("Only out of this dish. The others keep it.");
    });
  }, [store, slug]);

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

/** "Where it fits", because not every dish has the sentence. */
function whereToo(memory: FoodMemory, wish: OrderChangeId, slug: string): string {
  const isHere = plateIn(memory, slug).chosen.includes(wish);
  return isHere ? "Now in every dish where it fits." : "Now in every other dish where it fits.";
}

/** "Only in this dish" is said only when it is true: where the wish was chosen by hand, it stays. */
function whereNow(memory: FoodMemory, wish: OrderChangeId, slug: string): string {
  const isElsewhere = [...memory.orders].some(
    ([other, { chosen }]) => other !== slug && chosen.includes(wish),
  );
  if (!plateIn(memory, slug).chosen.includes(wish)) return "No longer in every dish.";
  return isElsewhere ? "No longer in every dish. It stays in this one." : "Now only in this dish.";
}

/** Long enough to look up from the box and read nine words, in ms. */
const newsTime = 5000;
