import { createContentCatalog, packEntriesFrom, parseStudioPack } from "@streetthai/content";
import frozenThinSlice from "../../../src/content/fixtures/frozen-thin-slice.json";

/**
 * A copy of the thin slice that never changes, so a test can name a phrase or count the rows while the
 * library grows. Checks of the content itself read the committed packs instead.
 */
export const frozenPack = parseStudioPack(frozenThinSlice);

export const frozenCatalog = createContentCatalog("internal", packEntriesFrom([frozenPack]));
