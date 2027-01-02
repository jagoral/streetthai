import type { Dish } from "@streetthai/content";
import { phrasePlace } from "@streetthai/content/phrase-places";
import { useRouteContext, useRouter } from "@tanstack/react-router";
import { useLayoutEffect } from "react";
import { useHere } from "../../lib/came-from.tsx";
import { dishListName } from "../food/dish-list-name.ts";
import { foodMemoryOf } from "../food/food-memory.ts";
import { FoodMenu } from "../food/food-menu.tsx";
import { WayBack } from "../three-places/place-parts.tsx";
import { usePlaceOnPage } from "../three-places/use-place-on-page.ts";
import { where } from "../three-places/where.ts";
import { dishesName } from "./dishes-name.ts";

export interface DishesPageProps {
  dishes: readonly Dish[];
}

/** All dishes, which open from "Eat and drink". A way back to it puts the focus on the dish that was open. */
export function DishesPage({ dishes }: DishesPageProps) {
  const { food, stage } = useRouteContext({ from: "__root__" });
  const router = useRouter();
  const here = useHere(dishesName);
  usePlaceOnPage();
  useLayoutEffect(() => {
    const last = stage.lastOpen.get(dishListName);
    if (router.state.location.state.isWayBack !== true || last === undefined) return;
    document.querySelector<HTMLElement>(`a[data-dish="${last}"]`)?.focus({ preventScroll: true });
  }, [router, stage]);
  return (
    <FoodMenu
      dishes={dishes}
      memory={stage}
      food={foodMemoryOf(food)}
      inPlaces={{
        title: dishesName,
        back: <WayBack to={toEatAndDrink} />,
        wayTo: (slug) => ({ to: where.dish, params: { slug }, state: here }),
      }}
    />
  );
}

const toEatAndDrink = {
  name: phrasePlace("eat").title,
  link: { to: where.place, params: { id: "eat" } },
} as const;
