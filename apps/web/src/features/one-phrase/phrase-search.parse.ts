import * as z from "zod/mini";
import { readListSearch } from "../saved/list-search.parse.ts";
import { lineLists, type PhraseSearch } from "./phrase-search.ts";

/**
 * Reads the list from an address, and leaves out one that the app does not have. The page calls it and not the route,
 * because every page of the app starts with the code of all routes. A place is looked up where its lines are drawn.
 */
export function readPhraseSearch(search: Record<string, unknown>): PhraseSearch {
  const { set, simple, from } = readListSearch(search);
  const list = z.enum(lineLists).safeParse(search["list"]);
  const place = z.string().safeParse(search["place"]);
  return {
    ...(list.success && { list: list.data }),
    ...(place.success && { place: place.data }),
    ...(set !== undefined && { set }),
    ...(simple !== undefined && { simple }),
    ...(from !== undefined && { from }),
  };
}
