import { createFileRoute } from "@tanstack/react-router";
import { PriceDrillScreen } from "../components/price-drill.tsx";

export const Route = createFileRoute("/prices")({
  component: PriceDrillPage,
});

function PriceDrillPage() {
  const { content, audio } = Route.useRouteContext();
  return <PriceDrillScreen prices={content.prices} audio={audio} />;
}
