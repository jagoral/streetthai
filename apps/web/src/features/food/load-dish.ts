import type { ContentCatalog, Dish, OrderChange, ShortOrders } from "@streetthai/content";
import { notFound } from "@tanstack/react-router";

/** What the page of a dish brings with it. */
export interface LoadedDish {
  readonly dish: Dish;
  /** What the Learner can ask for after the order. */
  readonly changes: readonly OrderChange[];
  /** The shortest ways to order it. */
  readonly short: ShortOrders | undefined;
  readonly dishes: readonly Dish[];
}

export async function loadDish(content: ContentCatalog, slug: string): Promise<LoadedDish> {
  const dish = await content.getDish(slug);
  if (dish === undefined) throw notFound();
  const [changes, short, dishes] = await Promise.all([
    content.getOrderChanges(slug),
    content.getShortOrders(slug),
    content.listDishes(),
  ]);
  return { dish, changes, short, dishes };
}
