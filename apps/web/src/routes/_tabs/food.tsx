import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../../components/app-shell.tsx";

export const Route = createFileRoute("/_tabs/food")({
  component: FoodPage,
});

function FoodPage() {
  return <AppShell title="Food" />;
}
