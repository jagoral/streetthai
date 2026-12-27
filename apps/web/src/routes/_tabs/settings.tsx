import { createFileRoute } from "@tanstack/react-router";
import { loadSampleCard } from "../../features/phrases/phrase-cards.ts";
import { SettingsHome } from "../../features/settings/settings-home.tsx";
import { pageTitle } from "../../lib/page-title.ts";

export const Route = createFileRoute("/_tabs/settings")({
  ssr: false,
  loader: ({ context }) => loadSampleCard(context.content),
  head: () => pageTitle("Settings"),
  component: SettingsPage,
});

function SettingsPage() {
  const sample = Route.useLoaderData();
  const { db, billingApi, clock, audio, focusReturn, stage, clickSoundsSetting, progressSync } =
    Route.useRouteContext();
  return (
    <SettingsHome
      connection={db}
      billingApi={billingApi}
      clock={clock}
      audio={audio}
      focusReturn={focusReturn}
      memory={stage}
      clickSoundsSetting={clickSoundsSetting}
      sample={sample}
      leftProgress={progressSync?.left}
      unclaimed={progressSync?.unclaimed}
    />
  );
}
