import { createFileRoute } from "@tanstack/react-router";
import { PassScreen } from "../features/settings/pass-screen.tsx";
import { PassStage } from "../features/settings/pass-stage.tsx";
import { ByWidth } from "../stage/by-width.tsx";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/settings/pass")({
  ssr: false,
  head: () => pageTitle("Thailand Pass"),
  component: PassPage,
});

function PassPage() {
  const { db, billingApi, clock, focusReturn, stage, clickSoundsSetting } = Route.useRouteContext();
  return (
    <ByWidth
      phone={<PassScreen connection={db} clock={clock} focusReturn={focusReturn} />}
      desktop={
        <PassStage
          connection={db}
          billingApi={billingApi}
          clock={clock}
          memory={stage}
          clickSoundsSetting={clickSoundsSetting}
          focusReturn={focusReturn}
        />
      }
    />
  );
}
