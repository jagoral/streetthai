import { Outlet, createFileRoute, useLocation } from "@tanstack/react-router";
import { AskPoliteWord } from "../features/learner/ask-polite-word.tsx";
import { ShowProvider } from "../features/lines/show-line.tsx";
import { LearnerLinesProvider } from "../features/lines/use-learner-lines.tsx";
import { PlacesFrame } from "../features/three-places/places-frame.tsx";
import { useEmergencyClips } from "../features/topics/use-emergency-clips.ts";

export const Route = createFileRoute("/new")({ component: Places });

/** The three places with what they share: the frame, the lines of the Learner, and the screen that shows one. */
function Places() {
  useEmergencyClips(useLocation({ select: ({ pathname }) => pathname }));
  return (
    <LearnerLinesProvider>
      <ShowProvider>
        <AskPoliteWord />
        <PlacesFrame>
          <Outlet />
        </PlacesFrame>
      </ShowProvider>
    </LearnerLinesProvider>
  );
}
