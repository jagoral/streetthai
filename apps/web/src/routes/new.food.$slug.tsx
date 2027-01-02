import { createFileRoute } from "@tanstack/react-router";
import { DishOnDesktop } from "../features/one-dish/dish-on-desktop.tsx";
import { DishOnPhone } from "../features/one-dish/dish-on-phone.tsx";
import { pageTitle } from "../lib/page-title.ts";
import { ByWidth } from "../stage/by-width.tsx";

export const Route = createFileRoute("/new/food/$slug")({
  loader: async ({ params, context }) =>
    (await import("../features/one-dish/load-dish.ts")).loadDish(context.content, params.slug),
  head: ({ loaderData }) => pageTitle(loaderData?.dish.name),
  component: DishPage,
});

function DishPage() {
  const loaded = Route.useLoaderData();
  return (
    <ByWidth
      phone={<DishOnPhone key={loaded.dish.slug} loaded={loaded} />}
      desktop={<DishOnDesktop loaded={loaded} />}
    />
  );
}
