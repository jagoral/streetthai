import { createFileRoute } from "@tanstack/react-router";
import { AccountScreen } from "../features/settings/account-screen.tsx";
import { AccountStage } from "../features/settings/account-stage.tsx";
import { ByWidth } from "../stage/by-width.tsx";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/settings/account")({
  ssr: false,
  head: () => pageTitle("Account"),
  component: AccountPage,
});

function AccountPage() {
  const { db, billingApi, clock, stage, clickSoundsSetting, progressSync } =
    Route.useRouteContext();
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
          leftProgress={progressSync?.left}
          unclaimed={progressSync?.unclaimed}
        />
      }
    />
  );
}
