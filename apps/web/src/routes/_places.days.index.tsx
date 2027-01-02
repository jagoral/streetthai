import { createFileRoute } from "@tanstack/react-router";
import { DaysOnDesktop } from "../features/my-days/days-desktop.tsx";
import { DaysOnPhone } from "../features/my-days/days-page.tsx";
import { pageTitle } from "../lib/page-title.ts";
import { ByWidth } from "../stage/by-width.tsx";

export const Route = createFileRoute("/_places/days/")({
  head: () => pageTitle("My days"),
  component: () => <ByWidth phone={<DaysOnPhone />} desktop={<DaysOnDesktop />} />,
});
