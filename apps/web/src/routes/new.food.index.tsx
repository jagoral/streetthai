import { createFileRoute } from "@tanstack/react-router";
import { DishesPage } from "../features/one-dish/dishes-page.tsx";
import { dishesName } from "../features/one-dish/dishes-name.ts";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/new/food/")({
  loader: ({ context }) => context.content.listDishes(),
  head: () => pageTitle(dishesName),
  component: Dishes,
});

function Dishes() {
  return <DishesPage dishes={Route.useLoaderData()} />;
}
