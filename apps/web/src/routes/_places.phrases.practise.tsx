import { createFileRoute } from "@tanstack/react-router";
import { PractiseOnDesktop, PractiseOnPhone } from "../features/phrases-place/practise-page.tsx";
import { pageTitle } from "../lib/page-title.ts";
import { ByWidth } from "../stage/by-width.tsx";

export const Route = createFileRoute("/_places/phrases/practise")({
  head: () => pageTitle("Listen and practise"),
  component: () => <ByWidth phone={<PractiseOnPhone />} desktop={<PractiseOnDesktop />} />,
});
