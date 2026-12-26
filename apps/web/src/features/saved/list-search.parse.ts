import * as z from "zod/mini";
import { phraseListNames, setOrigins, type ListSearch, type SetSearch } from "./list-search.ts";

/** Reads the list from an address, and leaves out one that the app does not have. */
export function readListSearch(search: Record<string, unknown>): ListSearch {
  const list = z.enum(phraseListNames).safeParse(search["list"]);
  const set = z.string().check(z.minLength(1)).safeParse(search["set"]);
  const simple = z.string().check(z.minLength(1)).safeParse(search["simple"]);
  return {
    ...(list.success ? { list: list.data } : {}),
    ...(set.success ? { set: set.data } : {}),
    ...(simple.success ? { simple: simple.data } : {}),
    ...readSetSearch(search),
  };
}

/** Reads where a Word Set was opened from its address. */
export function readSetSearch(search: Record<string, unknown>): SetSearch {
  const from = z.enum(setOrigins).safeParse(search["from"]);
  return from.success ? { from: from.data } : {};
}
