import { createFileRoute } from "@tanstack/react-router";
import { MonthOnDesktop } from "../features/my-days/days-desktop.tsx";
import { MonthOnPhone } from "../features/my-days/month-page.tsx";
import { pageTitle } from "../lib/page-title.ts";
import { ByWidth } from "../stage/by-width.tsx";

export const Route = createFileRoute("/_places/days/hear")({
  head: () => pageTitle("Hear a month"),
  component: () => <ByWidth phone={<MonthOnPhone />} desktop={<MonthOnDesktop />} />,
});
