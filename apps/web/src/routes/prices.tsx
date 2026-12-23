import { createFileRoute } from "@tanstack/react-router";
import { PriceDrillScreen } from "../features/price-drill/price-drill-screen.tsx";
import { PriceDrillStage } from "../features/price-drill/price-drill-stage.tsx";
import { ByWidth } from "../stage/by-width.tsx";

export const Route = createFileRoute("/prices")({
  loader: ({ context }) => context.content.listPrices(),
  component: PriceDrillPage,
});

function PriceDrillPage() {
  const prices = Route.useLoaderData();
  const { audio, stage } = Route.useRouteContext();
  return (
    <ByWidth
      phone={<PriceDrillScreen prices={prices} audio={audio} />}
      desktop={<PriceDrillStage prices={prices} audio={audio} memory={stage} />}
    />
  );
}
