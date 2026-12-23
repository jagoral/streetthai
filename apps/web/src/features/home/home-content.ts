import type { ContentCatalog } from "@streetthai/content";
import type { HomeContent } from "./home-stage.tsx";

/** What Home shows on a desktop: the free phrases from "How much is this?" on, a dish and a price. */
export async function loadHomeContent(catalog: ContentCatalog): Promise<HomeContent> {
  const [phrases, dishes, prices] = await Promise.all([
    catalog.listPhrases(),
    catalog.listDishes(),
    catalog.listPrices(),
  ]);
  const free = phrases.filter(({ access }) => access === "free");
  const first = Math.max(
    0,
    free.findIndex(({ id }) => id === firstPhrase),
  );
  return {
    phrases: [...free.slice(first), ...free.slice(0, first)],
    dish: dishes.find(({ slug }) => slug === sampleDish) ?? dishes[0],
    price: prices.find(({ amount }) => amount === sampleAmount) ?? prices[0],
  };
}

const firstPhrase = "how-much";
const sampleDish = "som-tam";
const sampleAmount = 105;
