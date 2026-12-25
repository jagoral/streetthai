import { createFileRoute } from "@tanstack/react-router";
import { useLayoutEffect } from "react";
import { dishListName } from "../../features/food/dish-desktop.tsx";
import { FoodList } from "../../features/food/food-list.tsx";
import { FoodMenu } from "../../features/food/food-menu.tsx";
import { useLearnerVoice } from "../../features/learner/use-learner-voice.ts";
import { ByWidth } from "../../stage/by-width.tsx";
import { pageTitle } from "../../lib/page-title.ts";

export const Route = createFileRoute("/_tabs/food")({
  loader: ({ context }) => context.content.listDishes(),
  head: () => pageTitle("Food"),
  component: FoodPage,
});

function FoodPage() {
  const dishes = Route.useLoaderData();
  const { db, stage } = Route.useRouteContext();
  return (
    <ByWidth
      phone={<FoodOnPhone />}
      desktop={<FoodMenu dishes={dishes} connection={db} memory={stage} />}
    />
  );
}

function FoodOnPhone() {
  const { db, listScroll } = Route.useRouteContext();
  useLayoutEffect(() => listScroll.follow(dishListName), [listScroll]);
  return <FoodList dishes={Route.useLoaderData()} voice={useLearnerVoice(db)} />;
}
