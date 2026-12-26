import { Navigate, createFileRoute } from "@tanstack/react-router";
import { loadSampleCard } from "../features/phrases/phrase-cards.ts";
import { PoliteStage } from "../features/settings/polite-stage.tsx";
import { ByWidth } from "../stage/by-width.tsx";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/settings/polite")({
  ssr: false,
  loader: ({ context }) => loadSampleCard(context.content, "takeaway"),
  head: () => pageTitle("Polite word"),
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
