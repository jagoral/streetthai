import { createFileRoute } from "@tanstack/react-router";
import { DishesPage } from "../features/phrases-place/dishes-page.tsx";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/new/food/")({
  loader: ({ context }) => context.content.listDishes(),
  head: () => pageTitle("Dishes"),
  component: Dishes,
});

function Dishes() {
  return <DishesPage menu={Route.useLoaderData()} />;
}
