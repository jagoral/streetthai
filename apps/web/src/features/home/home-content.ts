import type { ContentCatalog, Dish, PriceItem, TopicPhrase } from "@streetthai/content";
import { nextOnHome } from "../topics/next-phrase.ts";
import { noPlaces } from "../topics/places.ts";

/** What Home needs beyond the summaries of the Topics. */
export interface HomeContent {
  /** The card of the phrase a first visit starts with, which is in the page's HTML. */
  readonly first: TopicPhrase | undefined;
  readonly dish: Dish | undefined;
  readonly price: PriceItem | undefined;
}

export async function loadHomeContent(catalog: ContentCatalog): Promise<HomeContent> {
  const start = nextOnHome(catalog.topics, noPlaces, false);
  const [first, dishes, prices] = await Promise.all([
    start === undefined ? undefined : catalog.getPhrase(start.phrase.id),
    catalog.listDishes(),
    catalog.listPrices(),
  ]);
  return {
    first,
    dish: dishes.find(({ slug }) => slug === sampleDish) ?? dishes[0],
    price: prices.find(({ amount }) => amount === sampleAmount) ?? prices[0],
  };
}

const sampleDish = "som-tam";
const sampleAmount = 105;
