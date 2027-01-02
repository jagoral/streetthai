import * as z from "zod/mini";
import { lineLists, type PhraseSearch } from "./phrase-search.ts";

/**
 * Reads the list from an address, and leaves out one that the app does not have. The router gives a page the whole address
 * nevertheless, so the page reads it again. A place is looked up where its lines are
 * drawn, so that no page starts with the list of all places.
 */
export function readPhraseSearch(search: Record<string, unknown>): PhraseSearch {
  const list = z.enum(lineLists).safeParse(search["list"]);
  const place = z.string().safeParse(search["place"]);
  return {
    ...(list.success && { list: list.data }),
    ...(place.success && { place: place.data }),
  };
}
