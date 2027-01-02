import { createFileRoute } from "@tanstack/react-router";
import { LinesOnDesktop, LinesOnPhone } from "../features/phrases-place/lines-page.tsx";
import { readLinesSearch } from "../features/phrases-place/line-show.parse.ts";
import { pageTitle } from "../lib/page-title.ts";
import { ByWidth } from "../stage/by-width.tsx";

export const Route = createFileRoute("/new/phrases/lines")({
  validateSearch: readLinesSearch,
  head: () => pageTitle("Your lines"),
  component: Lines,
});

function Lines() {
  const { show = "lately" } = Route.useSearch();
  return <ByWidth phone={<LinesOnPhone show={show} />} desktop={<LinesOnDesktop show={show} />} />;
}
