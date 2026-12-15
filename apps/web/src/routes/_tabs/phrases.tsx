import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../../components/app-shell.tsx";

export const Route = createFileRoute("/_tabs/phrases")({
  component: PhrasesPage,
});

function PhrasesPage() {
  return <AppShell title="Phrases" />;
}
