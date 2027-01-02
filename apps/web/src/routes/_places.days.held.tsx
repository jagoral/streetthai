import { createFileRoute } from "@tanstack/react-router";
import { HeldOnDesktop } from "../features/my-days/days-desktop.tsx";
import { HeldOnPhone } from "../features/my-days/held-page.tsx";
import { pageTitle } from "../lib/page-title.ts";
import { ByWidth } from "../stage/by-width.tsx";

export const Route = createFileRoute("/_places/days/held")({
  head: () => pageTitle("A whole talk"),
  component: () => <ByWidth phone={<HeldOnPhone />} desktop={<HeldOnDesktop />} />,
});
