import { createFileRoute } from "@tanstack/react-router";
import { DayOnDesktop } from "../features/my-days/days-desktop.tsx";
import { DayOnPhone } from "../features/my-days/day-page.tsx";
import { pageTitle } from "../lib/page-title.ts";
import { ByWidth } from "../stage/by-width.tsx";

export const Route = createFileRoute("/_places/days/told")({
  head: () => pageTitle("One day"),
  component: () => <ByWidth phone={<DayOnPhone />} desktop={<DayOnDesktop />} />,
});
