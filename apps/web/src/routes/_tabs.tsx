import { createFileRoute } from "@tanstack/react-router";
import { LearnerShell } from "../components/app-shell.tsx";

export const Route = createFileRoute("/_tabs")({
  component: LearnerShell,
});
