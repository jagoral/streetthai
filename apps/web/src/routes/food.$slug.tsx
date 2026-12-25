import { createFileRoute, notFound } from "@tanstack/react-router";
import { DishDesktop } from "../features/food/dish-desktop.tsx";
import { DishScreen } from "../features/food/dish-screen.tsx";
import { readDishSearch } from "../features/food/dish-search.parse.ts";
import { useLearnerVoiceChoice } from "../features/learner/use-learner-voice.ts";
import { ByWidth } from "../stage/by-width.tsx";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/food/$slug")({
  validateSearch: readDishSearch,
  loader: async ({ params, context }) => {
    const dish = await context.content.getDish(params.slug);
    if (dish === undefined) throw notFound();
    return { dish, dishes: await context.content.listDishes() };
  },
  head: ({ loaderData }) => pageTitle(loaderData?.dish.name),
  component: DishPage,
});

function DishPage() {
  const { dish, dishes } = Route.useLoaderData();
  const { audio, db, listScroll, slower, stage } = Route.useRouteContext();
  const { voice, choose } = useLearnerVoiceChoice(db);
  const search = readDishSearch({ ...Route.useSearch() });
  const order = { search, dish, audio, voice, onVoiceChange: choose };
  return (
    <ByWidth
      phone={
        <DishScreen
          key={dish.slug}
          {...order}
          onBack={() => {
            if (search.list !== undefined) listScroll.returnTo(search.list);
          }}
        />
      }
      desktop={<DishDesktop {...order} dishes={dishes} slower={slower} memory={stage} />}
    />
  );
}
