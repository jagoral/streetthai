import { createFileRoute } from "@tanstack/react-router";
import { api } from "../../server/api.ts";

export const Route = createFileRoute("/api/$")({
  server: {
    handlers: {
      ANY: ({ request }) => api.fetch(request),
    },
  },
});
