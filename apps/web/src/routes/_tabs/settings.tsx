import { createFileRoute } from "@tanstack/react-router";
import { SettingsView } from "../../features/settings/settings-view.tsx";

export const Route = createFileRoute("/_tabs/settings")({
  ssr: false,
  component: SettingsPage,
});

function SettingsPage() {
  const { db } = Route.useRouteContext();
  return <SettingsView connection={db} />;
}
