import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { DishPage } from "../features/food/dish-page.tsx";
import { loadDish } from "../features/food/load-dish.ts";
import { dishes, lastDish } from "../features/phrases-place/dishes.ts";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/new/food/$slug")({
  loader: ({ params, context }) => loadDish(context.content, params.slug),
  head: ({ loaderData }) => pageTitle(loaderData?.dish.name),
  component: Dish,
});

function Dish() {
  const loaded = Route.useLoaderData();
  const { stage } = Route.useRouteContext();
  const { slug } = loaded.dish;
  useEffect(() => void stage.lastOpen.set(lastDish, slug), [slug, stage]);
  return <DishPage loaded={loaded} place={dishes} />;
}
