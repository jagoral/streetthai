import { createFileRoute } from "@tanstack/react-router";
import { PeopleOnDesktop } from "../features/my-days/days-desktop.tsx";
import { PeopleOnPhone } from "../features/my-days/people-page.tsx";
import { pageTitle } from "../lib/page-title.ts";
import { ByWidth } from "../stage/by-width.tsx";

export const Route = createFileRoute("/_places/days/people")({
  head: () => pageTitle("Real people you heard"),
  component: () => <ByWidth phone={<PeopleOnPhone />} desktop={<PeopleOnDesktop />} />,
});
