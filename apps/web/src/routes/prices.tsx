import { createFileRoute } from "@tanstack/react-router";
import { PriceDrillScreen } from "../features/price-drill/price-drill-screen.tsx";

export const Route = createFileRoute("/prices")({
  loader: ({ context }) => context.content.listPrices(),
  component: PriceDrillPage,
});

function PriceDrillPage() {
  const prices = Route.useLoaderData();
  const { audio } = Route.useRouteContext();
  return <PriceDrillScreen prices={prices} audio={audio} />;
}
