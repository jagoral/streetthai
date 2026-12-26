import { createFileRoute, useChildMatches } from "@tanstack/react-router";
import { useEffect } from "react";
import { LearnerShell } from "../components/app-shell.tsx";
import { useEmergencyClips } from "../features/topics/use-emergency-clips.ts";

export const Route = createFileRoute("/_tabs")({
  component: Tabs,
});

/** In another tab, Phrases forgets what the Learner looked for, so that it opens with all Topics again. */
function Tabs() {
  const { stage } = Route.useRouteContext();
  const tab = useChildMatches({ select: ([match]) => match?.fullPath });
  useEmergencyClips(tab);
  useEffect(() => {
    if (tab !== undefined && tab !== "/phrases") stage.findText.phrases = "";
  }, [stage, tab]);
  return <LearnerShell />;
}
