import { Navigate, createFileRoute } from "@tanstack/react-router";
import { PoliteStage } from "../features/settings/polite-stage.tsx";
import { ByWidth } from "../stage/by-width.tsx";

export const Route = createFileRoute("/settings/polite")({
  ssr: false,
  loader: async ({ context: { content } }) =>
    (await content.getPhrase("takeaway")) ?? (await content.listPhrases())[0],
  component: PolitePage,
});

/** A desktop address. The phone changes the polite word in a sheet over Settings. */
function PolitePage() {
  const sample = Route.useLoaderData();
  const { db, billingApi, clock, audio, stage, clickSoundsSetting } = Route.useRouteContext();
  return (
    <ByWidth
      phone={<Navigate to="/settings" replace />}
      desktop={
        <PoliteStage
          connection={db}
          billingApi={billingApi}
          clock={clock}
          memory={stage}
          clickSoundsSetting={clickSoundsSetting}
          audio={audio}
          sample={sample}
        />
      }
    />
  );
}
