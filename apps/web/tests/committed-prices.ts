import { createContentCatalog, type PriceItem } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { drillPrices } from "../src/features/price-drill/bare-numbers.ts";

/** The catalog of the library as it is now. */
export const catalog = createContentCatalog("internal", committedLibrary);

/** The prices of the library as it is now, whose lines have Word Meanings. */
export const committedPrices = await catalog.listPrices();

/** The same prices as the exercise gets them, with the bare numbers before them. */
export const committedDrillPrices = await drillPrices(catalog);

/** The committed prices of these amounts, in this order. */
export function pricesOf(...amounts: readonly number[]): readonly PriceItem[] {
  return amounts.flatMap(
    (amount) => committedPrices.find((price) => price.amount === amount) ?? [],
  );
}
