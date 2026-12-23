import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PaywallScreen } from "../features/paywall/paywall-screen.tsx";

export const Route = createFileRoute("/plans")({
  ssr: false,
  component: PlansPage,
});

function PlansPage() {
  const { db, billingApi, paddle, clock } = Route.useRouteContext();
  const navigate = useNavigate();

  return (
    <PaywallScreen
      connection={db}
      billingApi={billingApi}
      paddle={paddle}
      clock={clock}
      onClose={() => void navigate({ to: "/settings" })}
      onGoToSettings={() => void navigate({ to: "/settings" })}
    />
  );
}
