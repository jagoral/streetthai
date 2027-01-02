import { createFileRoute, useHydrated } from "@tanstack/react-router";
import { LinesOnDesktop, LinesOnPhone } from "../features/phrases-place/lines-page.tsx";
import { readLinesSearch } from "../features/phrases-place/line-show.parse.ts";
import { pageTitle } from "../lib/page-title.ts";
import { ByWidth } from "../stage/by-width.tsx";

export const Route = createFileRoute("/_places/phrases/lines")({
  validateSearch: readLinesSearch,
  head: () => pageTitle("Your lines"),
  component: Lines,
});

function Lines() {
  const { show: asked = first } = Route.useSearch();
  const show = useHydrated() ? asked : first;
  return <ByWidth phone={<LinesOnPhone show={show} />} desktop={<LinesOnDesktop show={show} />} />;
}

/** What the HTML of the page shows, which is the same for every address. */
const first = "lately";
