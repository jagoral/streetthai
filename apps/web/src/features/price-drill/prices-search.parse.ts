import * as z from "zod/mini";
import { readSetSearch } from "../saved/list-search.parse.ts";
import type { PricesSearch } from "./prices-search.ts";

/** Reads from an address where Listen to prices was opened. */
export function readPricesSearch(search: Record<string, unknown>): PricesSearch {
  const set = id.safeParse(search["set"]);
  const topic = id.safeParse(search["topic"]);
  return {
    ...(set.success ? { set: set.data } : {}),
    ...(topic.success ? { topic: topic.data } : {}),
    ...readSetSearch(search),
  };
}

const id = z.string().check(z.minLength(1));
