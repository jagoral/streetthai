import type { PricesExit } from "../src/features/price-drill/prices-search.ts";
import { pricesBack } from "../src/features/price-drill/prices-search.ts";

/** The way out of an exercise that was opened in Phrases. */
export const toPhrases: PricesExit = { link: pricesBack({}), onLeave: () => {} };
