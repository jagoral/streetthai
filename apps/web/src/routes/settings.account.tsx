import { createFileRoute } from "@tanstack/react-router";
import { CopyInSettings } from "../features/my-days/copy-in-settings.tsx";
import { AccountScreen } from "../features/settings/account-screen.tsx";
import { AccountStage } from "../features/settings/account-stage.tsx";
import { useSavedView } from "../features/saved/use-saved.tsx";
import { ByWidth } from "../stage/by-width.tsx";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/settings/account")({
  ssr: false,
  head: () => pageTitle("Account"),
  component: AccountPage,
});

function AccountPage() {
  const { db, billingApi, clock, stage, clickSoundsSetting, progressSync, saved } =
    Route.useRouteContext();
  const cannotReadSaved = useSavedView(saved).hasFailed;
  return (
    <ByWidth
      phone={
        <AccountScreen
          connection={db}
          billingApi={billingApi}
          clock={clock}
          cannotReadSaved={cannotReadSaved}
        />
      }
      desktop={
        <AccountStage
          connection={db}
          billingApi={billingApi}
          clock={clock}
          memory={stage}
          clickSoundsSetting={clickSoundsSetting}
          leftProgress={progressSync?.left}
          unclaimed={progressSync?.unclaimed}
          cannotReadSaved={cannotReadSaved}
          copy={<CopyInSettings />}
        />
      }
    />
  );
}
