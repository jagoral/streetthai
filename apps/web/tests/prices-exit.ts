import type { PricesExit } from "../src/features/price-drill/prices-search.ts";
import { pricesBack } from "../src/features/price-drill/prices-search.ts";

/** The way out of an exercise that was opened on Learn. */
export const toLearn: PricesExit = { link: pricesBack({}), onLeave: () => {} };
