import type { WayBack } from "../../lib/came-from.tsx";
import { wayToFound, type FoundIn } from "../saved/list-search.ts";

/** The part of the address of a dish that says where it was opened, when Back does not lead to the menu. */
export interface DishSearch {
  /** The list in which "Find a word" found the dish. */
  list?: FoundIn;
}

/** Where Back on the page of a dish leads, and its name. The list there opens at its old place. */
export function dishWayBack({ list }: DishSearch, menu: WayBack): WayBack {
  return list === undefined ? menu : wayToFound(list);
}
