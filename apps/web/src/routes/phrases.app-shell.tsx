import { Navigate, createFileRoute } from "@tanstack/react-router";

/**
 * The frame of the app without a screen. The service worker answers with this page for every address under
 * `/phrases/` whose own page the phone does not store. The router then sees the real address, loads its
 * card and shows it. Somebody who opens this address itself goes to Phrases.
 */
export const Route = createFileRoute("/phrases/app-shell")({
  ssr: false,
  component: () => <Navigate to="/phrases" replace />,
});
