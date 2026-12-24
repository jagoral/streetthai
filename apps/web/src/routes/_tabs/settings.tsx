import { createFileRoute } from "@tanstack/react-router";
import { SettingsHome } from "../../features/settings/settings-home.tsx";

export const Route = createFileRoute("/_tabs/settings")({
  ssr: false,
  loader: async ({ context: { content } }) =>
    (await content.getPhrase("not-spicy")) ?? (await content.listPhrases())[0],
  component: SettingsPage,
});

function SettingsPage() {
  const sample = Route.useLoaderData();
  const { db, billingApi, clock, audio, focusReturn, stage, clickSoundsSetting } =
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
    />
  );
}
