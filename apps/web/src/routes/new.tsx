import { Outlet, createFileRoute, useLocation } from "@tanstack/react-router";
import { AskPoliteWord } from "../features/learner/ask-polite-word.tsx";
import { ShowProvider } from "../features/lines/show-line.tsx";
import { LearnerLinesProvider } from "../features/lines/use-learner-lines.tsx";
import { PlacesFrame } from "../features/three-places/places-frame.tsx";
import { where } from "../features/three-places/where.ts";
import { useEmergencyClips } from "../features/topics/use-emergency-clips.ts";
import { withoutSlash } from "../lib/shown-path.ts";

export const Route = createFileRoute("/new")({ component: Places });

/** The first visit asks for the polite word at the right moment, so nothing asks on the two pages that lead to it. */
const leadsToFirstVisit: ReadonlySet<string> = new Set([where.today, where.days]);

function Places() {
  const path = useLocation({ select: ({ pathname }) => pathname });
  useEmergencyClips(path);
  return (
    <LearnerLinesProvider>
      <ShowProvider>
        {!leadsToFirstVisit.has(withoutSlash(path)) && <AskPoliteWord />}
        <PlacesFrame>
          <Outlet />
        </PlacesFrame>
      </ShowProvider>
    </LearnerLinesProvider>
  );
}
