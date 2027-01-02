import { linkOptions } from "@tanstack/react-router";
import type { FoodPlace } from "../food/food-place.ts";
import { where } from "../three-places/where.ts";

/** The menu and its dishes behind "Eat and drink". A dish that opens from another one keeps the way back of that one. */
export const dishes: FoodPlace = {
  menu: { name: "Dishes", link: { to: where.dishes } },
  showsOrderFirst: true,
  wayTo: (slug) => linkOptions({ to: where.dish, params: { slug }, state: true }),
};

/** The name under which the app knows the dish that was open last, which takes the focus back in the menu. */
export const lastDish = "last-dish";
