import { createFileRoute } from "@tanstack/react-router";
import { SoonPage } from "../features/three-places/soon-page.tsx";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/new/days")({
  head: () => pageTitle("My days"),
  component: () => <SoonPage title="My days">What you tell in your talks comes here.</SoonPage>,
});
