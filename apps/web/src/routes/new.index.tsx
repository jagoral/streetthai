import { createFileRoute } from "@tanstack/react-router";
import { SoonPage } from "../features/three-places/soon-page.tsx";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/new/")({
  head: () => pageTitle("Today"),
  component: () => <SoonPage title="Today">Your daily talk comes here.</SoonPage>,
});
