import { createFileRoute } from "@tanstack/react-router";
import { FoodList } from "../../components/food-list.tsx";

export const Route = createFileRoute("/_tabs/food")({
  component: FoodPage,
});

function FoodPage() {
  const { content } = Route.useRouteContext();
  return <FoodList dishes={content.dishes} />;
}
