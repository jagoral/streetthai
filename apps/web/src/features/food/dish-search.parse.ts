import * as z from "zod/mini";
import { wordsList } from "../words/set-words.ts";
import type { DishSearch } from "./dish-way-back.ts";

/** Reads where a dish was opened from its address, and leaves out what the app does not have. */
export function readDishSearch(search: Record<string, unknown>): DishSearch {
  const list = z.literal(wordsList).safeParse(search["list"]);
  return list.success ? { list: list.data } : {};
}
