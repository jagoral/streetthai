import { createFileRoute } from "@tanstack/react-router";
import { handleApiRequest } from "../../server/api.ts";

export const Route = createFileRoute("/api/$")({
  server: {
    handlers: {
      ANY: ({ request }) => handleApiRequest(request),
    },
  },
});
