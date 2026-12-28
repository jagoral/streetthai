import { createFileRoute, notFound } from "@tanstack/react-router";
import { EarlyTapSound, useEarlyTap } from "../audio/early-tap-sound.tsx";
import { DishDesktop } from "../features/food/dish-desktop.tsx";
import { dishListName } from "../features/food/dish-list-name.ts";
import { DishScreen } from "../features/food/dish-screen.tsx";
import { foodMemoryOf } from "../features/food/food-memory.ts";
import { readDishSearch } from "../features/food/dish-search.parse.ts";
import { AskPoliteWord } from "../features/learner/ask-polite-word.tsx";
import { useLearner, useLearnerVoiceChoice } from "../features/learner/use-learner-voice.ts";
import { ByWidth } from "../stage/by-width.tsx";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/food/$slug")({
  validateSearch: readDishSearch,
  loader: async ({ params, context }) => {
    const dish = await context.content.getDish(params.slug);
    if (dish === undefined) throw notFound();
    const [changes, short, dishes] = await Promise.all([
      context.content.getOrderChanges(params.slug),
      context.content.getShortOrders(params.slug),
      context.content.listDishes(),
    ]);
    return { dish, changes, short, dishes };
  },
  head: ({ loaderData }) => pageTitle(loaderData?.dish.name),
  component: DishPage,
});

function DishPage() {
  const { dish, changes, short, dishes } = Route.useLoaderData();
  const { audio, db, food, listScroll, slower, stage } = Route.useRouteContext();
  const { voice } = useLearnerVoiceChoice(db);
  const learner = useLearner(db);
  useEarlyTap(learner.isKnown ? learner.voice !== undefined : undefined);
  const memory = foodMemoryOf(food);
  const search = readDishSearch({ ...Route.useSearch() });
  const onBack = () => listScroll.returnTo(search.list ?? dishListName);
  const order = { search, dish, changes, short, audio, slower, voice, onBack };
  return (
    <>
      <EarlyTapSound />
      <AskPoliteWord />
      <ByWidth
        phone={<DishScreen key={dish.slug} {...order} food={memory} />}
        desktop={<DishDesktop {...order} dishes={dishes} memory={stage} food={memory} />}
      />
    </>
  );
}
