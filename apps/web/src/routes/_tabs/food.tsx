import { createFileRoute } from "@tanstack/react-router";
import { useLayoutEffect } from "react";
import { dishListName } from "../../features/food/dish-list-name.ts";
import { foodMemoryOf } from "../../features/food/food-memory.ts";
import { FoodMenu, showFocusedDish } from "../../features/food/food-menu.tsx";
import { pageTitle } from "../../lib/page-title.ts";

export const Route = createFileRoute("/_tabs/food")({
  loader: ({ context }) => context.content.listDishes(),
  head: () => pageTitle("Food"),
  component: FoodPage,
});

function FoodPage() {
  const { food, listScroll, stage } = Route.useRouteContext();
  useLayoutEffect(() => {
    const unfollow = listScroll.follow(dishListName);
    showFocusedDish();
    return unfollow;
  }, [listScroll]);
  return <FoodMenu dishes={Route.useLoaderData()} memory={stage} food={foodMemoryOf(food)} />;
}
