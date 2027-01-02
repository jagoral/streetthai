import type { Dish } from "@streetthai/content";
import { phrasePlace } from "@streetthai/content/phrase-places";
import { useRouteContext, useRouter } from "@tanstack/react-router";
import { useLayoutEffect } from "react";
import { useHere } from "../../lib/came-from.tsx";
import { foodMemoryOf } from "../food/food-memory.ts";
import { FoodMenu, showFocusedDish } from "../food/food-menu.tsx";
import { WayBack } from "../three-places/place-parts.tsx";
import { usePlaceOnPage } from "../three-places/use-place-on-page.ts";
import { where } from "../three-places/where.ts";
import { dishes, lastDish } from "./dishes.ts";

export interface DishesPageProps {
  menu: readonly Dish[];
}

/** The menu as it opens from "Eat and drink". A way back to it puts the focus on the dish that was open. */
export function DishesPage({ menu }: DishesPageProps) {
  const { food, stage } = useRouteContext({ from: "__root__" });
  const router = useRouter();
  const here = useHere(dishes.menu.name);
  usePlaceOnPage();
  useLayoutEffect(() => {
    const last = stage.lastOpen.get(lastDish);
    if (router.state.location.state.isWayBack !== true || last === undefined) return;
    document.querySelector<HTMLElement>(`a[data-dish="${last}"]`)?.focus({ preventScroll: true });
    showFocusedDish();
  }, [router, stage]);
  return (
    <FoodMenu
      dishes={menu}
      memory={stage}
      food={foodMemoryOf(food)}
      place={{ ...dishes, wayTo: (slug) => ({ ...dishes.wayTo(slug), state: here }) }}
      back={<WayBack to={toEatAndDrink} />}
    />
  );
}

const toEatAndDrink = {
  name: phrasePlace("eat").title,
  link: { to: where.place, params: { id: "eat" } },
} as const;
