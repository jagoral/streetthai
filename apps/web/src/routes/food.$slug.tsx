import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { AppShell, BodyText } from "../components/app-shell.tsx";
import { DishScreen } from "../features/food/dish-screen.tsx";
import { useLearnerVoice } from "../features/learner/use-learner-voice.ts";

export const Route = createFileRoute("/food/$slug")({
  loader: async ({ params, context }) => {
    const dish = await context.content.getDish(params.slug);
    if (dish === undefined) throw notFound();
    return dish;
  },
  component: DishPage,
  notFoundComponent: DishNotFound,
});

function DishPage() {
  const dish = Route.useLoaderData();
  const { audio, db } = Route.useRouteContext();
  const voice = useLearnerVoice(db);
  return <DishScreen key={dish.slug} dish={dish} audio={audio} initialVoice={voice} />;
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
