import { createFileRoute } from "@tanstack/react-router";
import { EarlyTaps } from "../features/learner/early-taps.tsx";
import { PlaceOnDesktop, PlaceOnPhone } from "../features/phrases-place/place-page.tsx";
import { pageTitle } from "../lib/page-title.ts";
import { ByWidth } from "../stage/by-width.tsx";

export const Route = createFileRoute("/_places/phrases/places/$id")({
  loader: async ({ context, params }) =>
    (await import("../features/phrases-place/load-place.ts")).loadPlace(context.content, params.id),
  staleTime: Number.POSITIVE_INFINITY,
  head: ({ loaderData }) => pageTitle(loaderData?.title),
  component: Place,
});

function Place() {
  const loaded = Route.useLoaderData();
  return (
    <>
      <EarlyTaps />
      <ByWidth
        phone={<PlaceOnPhone key={loaded.id} loaded={loaded} />}
        desktop={<PlaceOnDesktop loaded={loaded} />}
      />
    </>
  );
}
