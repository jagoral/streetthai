import { createFileRoute } from "@tanstack/react-router";
import { DishesPage } from "../features/phrases-place/dishes-page.tsx";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/_places/food/")({
  loader: ({ context }) => context.content.listDishes(),
  staleTime: Number.POSITIVE_INFINITY,
  head: () => pageTitle("Dishes"),
  component: Dishes,
});

function Dishes() {
  return <DishesPage menu={Route.useLoaderData()} />;
}
