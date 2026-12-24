import { createFileRoute } from "@tanstack/react-router";
import { HelpScreen } from "../features/settings/help-screen.tsx";
import { HelpStage } from "../features/settings/help-stage.tsx";
import { ByWidth } from "../stage/by-width.tsx";

export const Route = createFileRoute("/settings/help")({ component: HelpPage });

function HelpPage() {
  const { db, billingApi, clock, stage, clickSoundsSetting } = Route.useRouteContext();
  return (
    <ByWidth
      phone={<HelpScreen />}
      desktop={
        <HelpStage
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
