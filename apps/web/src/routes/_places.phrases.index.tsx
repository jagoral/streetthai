import { createFileRoute } from "@tanstack/react-router";
import { EarlyTaps } from "../features/learner/early-taps.tsx";
import { PhrasesOnDesktop } from "../features/phrases-place/phrases-on-desktop.tsx";
import { PhrasesPage } from "../features/phrases-place/phrases-page.tsx";
import { pageTitle } from "../lib/page-title.ts";
import { ByWidth } from "../stage/by-width.tsx";

export const Route = createFileRoute("/_places/phrases/")({
  loader: async ({ context }) =>
    (await import("../features/phrases-place/load-place.ts")).loadPhrases(context.content),
  staleTime: Number.POSITIVE_INFINITY,
  head: () => pageTitle("Phrases"),
  component: Phrases,
});

function Phrases() {
  const { dayOne, eat } = Route.useLoaderData();
  return (
    <>
      <EarlyTaps />
      <ByWidth phone={<PhrasesPage dayOne={dayOne} />} desktop={<PhrasesOnDesktop first={eat} />} />
    </>
  );
}
