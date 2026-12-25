import { createContentCatalog, type PriceItem } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";

/** The prices of the library as it is now, whose lines have Word Meanings. */
export const committedPrices = await createContentCatalog(
  "internal",
  committedLibrary,
).listPrices();

/** The committed prices of these amounts, in this order. */
export function pricesOf(...amounts: readonly number[]): readonly PriceItem[] {
  return amounts.flatMap(
    (amount) => committedPrices.find((price) => price.amount === amount) ?? [],
  );
}
