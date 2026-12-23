import { createFileRoute } from "@tanstack/react-router";
import { AccountScreen } from "../features/settings/account-screen.tsx";

export const Route = createFileRoute("/settings/account")({
  ssr: false,
  component: AccountPage,
});

function AccountPage() {
  const { db, billingApi, clock } = Route.useRouteContext();
  return <AccountScreen connection={db} billingApi={billingApi} clock={clock} />;
}
