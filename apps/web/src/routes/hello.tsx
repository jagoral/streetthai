import { createFileRoute } from "@tanstack/react-router";
import { where } from "../features/three-places/where.ts";
import { leadOn } from "../lib/lead-on.ts";

export const Route = createFileRoute("/hello")({
  beforeLoad: ({ location }) => leadOn(location, where.today),
});
