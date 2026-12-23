import { createFileRoute } from "@tanstack/react-router";
import { AccountStage } from "../../features/settings/account-stage.tsx";
import { SettingsView } from "../../features/settings/settings-view.tsx";
import { ByWidth } from "../../stage/by-width.tsx";

export const Route = createFileRoute("/_tabs/settings")({
  ssr: false,
  loader: async ({ context: { content } }) =>
    (await content.getPhrase("not-spicy")) ?? (await content.listPhrases())[0],
  component: SettingsPage,
});

function SettingsPage() {
  const sample = Route.useLoaderData();
  const { db, billingApi, clock, audio, focusReturn, stage } = Route.useRouteContext();
  return (
    <ByWidth
      phone={
        <SettingsView
          connection={db}
          billingApi={billingApi}
          clock={clock}
          audio={audio}
          focusReturn={focusReturn}
          sample={sample}
        />
      }
      desktop={
        <AccountStage connection={db} billingApi={billingApi} clock={clock} memory={stage} />
      }
    />
  );
}
