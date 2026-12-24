import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { AppShell, BodyText } from "../components/app-shell.tsx";
import { DishDesktop } from "../features/food/dish-desktop.tsx";
import { DishScreen } from "../features/food/dish-screen.tsx";
import { useLearnerVoiceChoice } from "../features/learner/use-learner-voice.ts";
import { ByWidth } from "../stage/by-width.tsx";

export const Route = createFileRoute("/food/$slug")({
  loader: async ({ params, context }) => {
    const dish = await context.content.getDish(params.slug);
    if (dish === undefined) throw notFound();
    return { dish, dishes: await context.content.listDishes() };
  },
  component: DishPage,
  notFoundComponent: DishNotFound,
});

function DishPage() {
  const { dish, dishes } = Route.useLoaderData();
  const { audio, db, slower, stage } = Route.useRouteContext();
  const { voice, choose } = useLearnerVoiceChoice(db);
  const order = { dish, audio, voice, onVoiceChange: choose };
  return (
    <ByWidth
      phone={<DishScreen key={dish.slug} {...order} />}
      desktop={<DishDesktop {...order} dishes={dishes} slower={slower} memory={stage} />}
    />
  );
}

function DishNotFound() {
  return (
    <AppShell title="Dish not found">
      <BodyText>This dish is not in the app.</BodyText>
      <Link to="/food" className="text-ui-md font-medium underline underline-offset-4">
        Back to Food
      </Link>
    </AppShell>
  );
}
