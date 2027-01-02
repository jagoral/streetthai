import { createFileRoute } from "@tanstack/react-router";
import { leadOn } from "../lib/lead-on.ts";

/** The addresses under which testers saw the new app before it took the place of the old one. */
export const Route = createFileRoute("/new/$")({
  beforeLoad: ({ location }) => leadOn(location, location.pathname.replace(/^\/new\/*/, "/")),
});
