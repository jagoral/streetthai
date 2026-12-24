import { Navigate, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/settings/polite")({ component: PolitePage });

/** A desktop address. The phone changes the polite word in a sheet over Settings. */
function PolitePage() {
  return <Navigate to="/settings" replace />;
}
