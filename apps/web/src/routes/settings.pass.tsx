import { createFileRoute } from "@tanstack/react-router";
import { PassScreen } from "../features/settings/pass-screen.tsx";

export const Route = createFileRoute("/settings/pass")({
  ssr: false,
  component: PassPage,
});

function PassPage() {
  const { db, clock, focusReturn } = Route.useRouteContext();
  return <PassScreen connection={db} clock={clock} focusReturn={focusReturn} />;
}
