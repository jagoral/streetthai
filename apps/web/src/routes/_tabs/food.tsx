import { createFileRoute } from "@tanstack/react-router";
import { useLayoutEffect } from "react";
import { dishListName } from "../../features/food/dish-desktop.tsx";
import { FoodMenu } from "../../features/food/food-menu.tsx";
import { pageTitle } from "../../lib/page-title.ts";

export const Route = createFileRoute("/_tabs/food")({
  loader: ({ context }) => context.content.listDishes(),
  head: () => pageTitle("Food"),
  component: FoodPage,
});

function FoodPage() {
  const { db, listScroll, stage } = Route.useRouteContext();
  useLayoutEffect(() => listScroll.follow(dishListName), [listScroll]);
  return <FoodMenu dishes={Route.useLoaderData()} connection={db} memory={stage} />;
}
