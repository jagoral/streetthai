import { createFileRoute } from "@tanstack/react-router";
import { DishPage } from "../features/food/dish-page.tsx";
import { readDishSearch } from "../features/food/dish-search.parse.ts";
import { loadDish } from "../features/food/load-dish.ts";
import { AskPoliteWord } from "../features/learner/ask-polite-word.tsx";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/food/$slug")({
  validateSearch: readDishSearch,
  loader: ({ params, context }) => loadDish(context.content, params.slug),
  head: ({ loaderData }) => pageTitle(loaderData?.dish.name),
  component: Dish,
});

function Dish() {
  return (
    <>
      <AskPoliteWord />
      <DishPage loaded={Route.useLoaderData()} search={readDishSearch({ ...Route.useSearch() })} />
    </>
  );
}
