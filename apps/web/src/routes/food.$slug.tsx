import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { AppShell, BodyText } from "../components/app-shell.tsx";
import { DishScreen } from "../components/dish-screen.tsx";

export const Route = createFileRoute("/food/$slug")({
  loader: ({ params, context }) => {
    const dish = context.content.dishes.find((candidate) => candidate.slug === params.slug);
    if (dish === undefined) throw notFound();
    return dish;
  },
  component: DishPage,
  notFoundComponent: DishNotFound,
});

function DishPage() {
  const dish = Route.useLoaderData();
  return <DishScreen key={dish.slug} dish={dish} />;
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
