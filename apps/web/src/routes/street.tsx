import { createFileRoute, redirect } from "@tanstack/react-router";
import { useCallback } from "react";
import { useLearnerVoice } from "../features/learner/use-learner-voice.ts";
import { streetTitle } from "../features/street/street-copy.ts";
import { StreetScreen } from "../features/street/street-screen.tsx";
import streetStyles from "../features/street/street.css?url";
import { loadStreetTalks } from "../features/street/street-talk.ts";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/street")({
  loader: async ({ context: { content } }) => {
    const talks = await loadStreetTalks(content);
    if (talks === undefined) throw redirect({ to: "/", replace: true });
    return { talks };
  },
  head: () => ({
    meta: [{ title: pageTitle(streetTitle) }],
    links: [{ rel: "stylesheet", href: streetStyles }],
  }),
  staleTime: Number.POSITIVE_INFINITY,
  component: StreetPage,
});

function StreetPage() {
  const { talks } = Route.useLoaderData();
  const { db, clock } = Route.useRouteContext();
  const voice = useLearnerVoice(db);
  const navigate = Route.useNavigate();
  const leave = useCallback(() => void navigate({ to: "/" }), [navigate]);
  return (
    <StreetScreen talks={talks} voice={voice} clock={clock} random={Math.random} onLeave={leave} />
  );
}
