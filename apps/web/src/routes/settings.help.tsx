import { createFileRoute } from "@tanstack/react-router";
import { HelpScreen } from "../features/settings/help-screen.tsx";

export const Route = createFileRoute("/settings/help")({ component: HelpScreen });
