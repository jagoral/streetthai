import { createFileRoute } from "@tanstack/react-router";
import { SettingsView } from "../../features/settings/settings-view.tsx";

export const Route = createFileRoute("/_tabs/settings")({
  ssr: false,
  loader: async ({ context: { content } }) =>
    (await content.getPhrase("not-spicy")) ?? (await content.listPhrases())[0],
  component: SettingsPage,
});

function SettingsPage() {
  const sample = Route.useLoaderData();
  const { db, billingApi, clock, audio, focusReturn } = Route.useRouteContext();
  return (
    <SettingsView
      connection={db}
      billingApi={billingApi}
      clock={clock}
      audio={audio}
      focusReturn={focusReturn}
      sample={sample}
    />
  );
}
