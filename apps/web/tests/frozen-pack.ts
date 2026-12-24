import { createContentCatalog, packEntriesFrom, parseStudioPack } from "@streetthai/content";
import frozenLibrary from "../../../src/content/fixtures/frozen-library.json";

/**
 * A copy of the packs of 24 December 2026 that never changes, so a test can name a phrase or count the
 * rows while the library grows. Checks of the content itself read the committed packs instead.
 */
export const frozenPacks = frozenLibrary.map(parseStudioPack);

export const frozenCatalog = createContentCatalog("internal", packEntriesFrom(frozenPacks));

/** Everything in the frozen packs, whatever its Topic. */
export const frozenPack = {
  phrases: await frozenCatalog.listPhrases(),
  prices: await frozenCatalog.listPrices(),
  dishes: await frozenCatalog.listDishes(),
};
