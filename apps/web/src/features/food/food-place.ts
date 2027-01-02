import { linkOptions, type LinkProps } from "@tanstack/react-router";
import type { WayBack } from "../../lib/came-from.tsx";
import type { DishSearch } from "./dish-way-back.ts";

/** Where the menu and its dishes live. The menu and the page of a dish are the same in each of these places. */
export interface FoodPlace {
  /** The menu, with its title. The way back of a dish leads there. */
  readonly menu: WayBack;
  /** Whether what somebody says comes before what the dish is, where a low phone has no room for both over the keys. */
  readonly showsOrderFirst?: boolean;
  readonly wayTo: (slug: string, search?: DishSearch) => LinkProps;
}

/** The tab "Food". */
export const foodToday: FoodPlace = {
  menu: { name: "Food", link: { to: "/food", resetScroll: false } },
  wayTo: (slug, search = {}) => linkOptions({ to: "/food/$slug", params: { slug }, search }),
};
