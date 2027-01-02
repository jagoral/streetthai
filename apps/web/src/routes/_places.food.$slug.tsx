import { createFileRoute, useHydrated } from "@tanstack/react-router";
import { useEffect } from "react";
import { DishPage } from "../features/food/dish-page.tsx";
import { readDishSearch } from "../features/food/dish-search.parse.ts";
import { lastDish } from "../features/food/food-place.ts";
import { loadDish } from "../features/food/load-dish.ts";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/_places/food/$slug")({
  validateSearch: readDishSearch,
  loader: ({ params, context }) => loadDish(context.content, params.slug),
  staleTime: Number.POSITIVE_INFINITY,
  head: ({ loaderData }) => pageTitle(loaderData?.dish.name),
  component: Dish,
});

function Dish() {
  const loaded = Route.useLoaderData();
  const { stage } = Route.useRouteContext();
  const asked = readDishSearch({ ...Route.useSearch() });
  const search = useHydrated() ? asked : {};
  const { slug } = loaded.dish;
  useEffect(() => void stage.lastOpen.set(lastDish, slug), [slug, stage]);
  return <DishPage loaded={loaded} search={search} />;
}
