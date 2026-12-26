import { linkOptions } from "@tanstack/react-router";
import { wordsList, wordsTitle } from "../words/set-words.ts";

/** The part of the address of a dish that says where it was opened, when Back does not lead to Food. */
export interface DishSearch {
  /** "Find a word" found the dish. */
  list?: typeof wordsList;
}

/** Where Back on the page of a dish leads, and its name. The list there opens at its old place. */
export function dishWayBack({ list }: DishSearch) {
  return list === undefined
    ? { name: "Food", link: linkOptions({ to: "/food", resetScroll: false }) }
    : { name: wordsTitle, link: linkOptions({ to: "/phrases/words", resetScroll: false }) };
}
