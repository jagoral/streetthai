import { Outlet, createFileRoute, useLocation } from "@tanstack/react-router";
import { useEffect } from "react";
import { AskPoliteWord } from "../features/learner/ask-polite-word.tsx";
import { ShowProvider } from "../features/lines/show-line.tsx";
import { LearnerLinesProvider } from "../features/lines/use-learner-lines.tsx";
import { PlacesFrame } from "../features/three-places/places-frame.tsx";
import { where } from "../features/three-places/where.ts";
import { useEmergencyClips } from "../features/topics/use-emergency-clips.ts";
import { isTab } from "../lib/screen-change.ts";
import { withoutSlash } from "../lib/shown-path.ts";

export const Route = createFileRoute("/_places")({ component: Places });

/** The first visit asks for the polite word at the right moment, so the two pages that lead to it don't. The list of dishes has no line of the Learner. */
const neverAsks: ReadonlySet<string> = new Set([where.today, where.days, where.dishes]);

function Places() {
  const path = useLocation({ select: ({ pathname }) => pathname });
  const { stage } = Route.useRouteContext();
  const tab = isTab(path) ? withoutSlash(path) : undefined;
  useEmergencyClips(path);
  useEffect(() => {
    if (tab !== undefined) stage.findText[tab === where.phrases ? "words" : "phrases"] = "";
  }, [stage, tab]);
  return (
    <LearnerLinesProvider>
      <ShowProvider>
        {!neverAsks.has(withoutSlash(path)) && <AskPoliteWord />}
        <PlacesFrame>
          <Outlet />
        </PlacesFrame>
      </ShowProvider>
    </LearnerLinesProvider>
  );
}
