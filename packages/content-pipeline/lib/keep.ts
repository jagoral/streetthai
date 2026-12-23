import type { Dish, PriceItem, StudioPack } from "@streetthai/content";

/**
 * The items a run must not pay for again: everything in `packs`, earlier packs winning, except the
 * ids the owner asked to rewrite. `undefined` when there is no earlier pack.
 */
export function itemsToKeep(
  packs: readonly StudioPack[],
  rewrite: readonly string[],
): StudioPack | undefined {
  const [first] = packs;
  if (first === undefined) return undefined;
  return {
    ...first,
    phrases: firstOfEach(
      packs.flatMap((pack) => pack.phrases),
      byId,
      rewrite,
    ),
    prices: firstOfEach(
      packs.flatMap((pack) => pack.prices),
      byId,
      rewrite,
    ),
    dishes: firstOfEach(
      packs.flatMap((pack) => pack.dishes),
      bySlug,
      rewrite,
    ),
  };
}

function firstOfEach<Item>(
  items: readonly Item[],
  key: (item: Item) => string,
  rewrite: readonly string[],
): Item[] {
  const kept = new Map<string, Item>();
  for (const item of items) {
    if (!kept.has(key(item)) && !rewrite.includes(key(item))) kept.set(key(item), item);
  }
  return [...kept.values()];
}

const byId = (item: Pick<PriceItem, "id">) => item.id;
const bySlug = (item: Pick<Dish, "slug">) => item.slug;
