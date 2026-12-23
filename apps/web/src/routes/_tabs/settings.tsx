import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { SettingsView } from "../../features/settings/settings-view.tsx";

export const Route = createFileRoute("/_tabs/settings")({
  ssr: false,
  component: SettingsPage,
});

function SettingsPage() {
  const { db, billingApi, clock } = Route.useRouteContext();
  const navigate = useNavigate();

  return (
    <SettingsView
      connection={db}
      billingApi={billingApi}
      clock={clock}
      onNavigate={(to) => void navigate({ to })}
    />
  );
}
