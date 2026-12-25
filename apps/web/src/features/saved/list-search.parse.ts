import { z } from "zod";
import { phraseListNames, type ListSearch } from "./list-search.ts";

/** Reads the list from an address, and leaves out one that the app does not have. */
export function readListSearch(search: Record<string, unknown>): ListSearch {
  const list = z.enum(phraseListNames).safeParse(search["list"]);
  const set = z.string().min(1).safeParse(search["set"]);
  return {
    ...(list.success ? { list: list.data } : {}),
    ...(set.success ? { set: set.data } : {}),
  };
}
