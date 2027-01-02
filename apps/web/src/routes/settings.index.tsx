import { createFileRoute } from "@tanstack/react-router";
import { CopyInSettings } from "../features/my-days/copy-in-settings.tsx";
import { loadSampleCard } from "../features/phrases/phrase-cards.ts";
import { useSavedView } from "../features/saved/use-saved.tsx";
import { SettingsHome } from "../features/settings/settings-home.tsx";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/settings/")({
  ssr: false,
  loader: ({ context }) => loadSampleCard(context.content),
  head: () => pageTitle("Settings"),
  component: SettingsPage,
});

function SettingsPage() {
  const sample = Route.useLoaderData();
  const {
    db,
    billingApi,
    clock,
    audio,
    focusReturn,
    stage,
    clickSoundsSetting,
    progressSync,
    saved,
  } = Route.useRouteContext();
  const { hasFailed } = useSavedView(saved);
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
      cannotReadSaved={hasFailed}
      copy={<CopyInSettings />}
    />
  );
}
