import { createFileRoute } from "@tanstack/react-router";
import { AccountScreen } from "../features/settings/account-screen.tsx";
import { AccountStage } from "../features/settings/account-stage.tsx";
import { ByWidth } from "../stage/by-width.tsx";

export const Route = createFileRoute("/settings/account")({
  ssr: false,
  component: AccountPage,
});

function AccountPage() {
  const { db, billingApi, clock, stage, clickSoundsSetting } = Route.useRouteContext();
  return (
    <ByWidth
      phone={<AccountScreen connection={db} billingApi={billingApi} clock={clock} />}
      desktop={
        <AccountStage
          connection={db}
          billingApi={billingApi}
          clock={clock}
          memory={stage}
          clickSoundsSetting={clickSoundsSetting}
        />
      }
    />
  );
}
