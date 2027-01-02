import type { ContentCatalog, Dish, OrderChange, ShortOrders } from "@streetthai/content";
import { notFound } from "@tanstack/react-router";
import { dishGroups } from "../food/dish-groups.ts";
import type { PaneGroup } from "../lines/lines-pane.tsx";

/** What the page of a dish brings with it. */
export interface LoadedDish {
  readonly dish: Dish;
  readonly changes: readonly OrderChange[];
  readonly short: ShortOrders | undefined;
  /** The names of all dishes, for the list beside an open one on a laptop. */
  readonly menu: readonly PaneGroup[];
}

export async function loadDish(content: ContentCatalog, slug: string): Promise<LoadedDish> {
  const dish = await content.getDish(slug);
  if (dish === undefined) throw notFound();
  const [changes, short, dishes] = await Promise.all([
    content.getOrderChanges(slug),
    content.getShortOrders(slug),
    content.listDishes(),
  ]);
  const menu = dishGroups(dishes).map(({ title, star, others }) => ({
    title,
    rows: [star, ...others].map(({ slug: id, name }) => ({ id, title: name })),
  }));
  return { dish, changes, short, menu };
}
