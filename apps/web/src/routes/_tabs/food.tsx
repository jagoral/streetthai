import { createFileRoute } from "@tanstack/react-router";
import { FoodList } from "../../features/food/food-list.tsx";
import { FoodMenu } from "../../features/food/food-menu.tsx";
import { ByWidth } from "../../stage/by-width.tsx";

export const Route = createFileRoute("/_tabs/food")({
  loader: ({ context }) => context.content.listDishes(),
  component: FoodPage,
});

function FoodPage() {
  const dishes = Route.useLoaderData();
  const { db, stage } = Route.useRouteContext();
  return (
    <ByWidth
      phone={<FoodList dishes={dishes} />}
      desktop={<FoodMenu dishes={dishes} connection={db} memory={stage} />}
    />
  );
}
