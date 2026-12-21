import { createFileRoute } from "@tanstack/react-router";
import { FoodList } from "../../features/food/food-list.tsx";

export const Route = createFileRoute("/_tabs/food")({
  loader: ({ context }) => context.content.listDishes(),
  component: FoodPage,
});

function FoodPage() {
  const dishes = Route.useLoaderData();
  return <FoodList dishes={dishes} />;
}
