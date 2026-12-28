import {
  createFileRoute,
  redirect,
  useHydrated,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import { useEffect } from "react";
import { useOpenConversation } from "../features/conversation/use-open-conversation.ts";
import { ChoicePage } from "../features/landing/choice-page.tsx";
import { loadLandingContent } from "../features/landing/landing-content.ts";
import { useLearner } from "../features/learner/use-learner-voice.ts";
import { useOpener } from "../lib/focus-return.ts";
import { pageTitle } from "../lib/page-title.ts";

declare module "@tanstack/react-router" {
  interface HistoryState {
    /** Whether the landing page lies under this page in the history of the browser. */
    fromLanding?: boolean;
  }
}

export const Route = createFileRoute("/polite-word")({
  loader: async ({ context: { content } }) => {
    const landing = await loadLandingContent(content);
    if (landing === undefined) throw redirect({ to: "/", replace: true });
    return { landing };
  },
  staleTime: Number.POSITIVE_INFINITY,
  head: () => pageTitle("Choose your polite word"),
  component: PoliteWordPage,
});

/**
 * The question between the landing page and the first conversation. Whoever has started changes it in Settings. Whoever
 * signed in on the landing page goes to Home from here, because they are not new.
 */
function PoliteWordPage() {
  const { landing } = Route.useLoaderData();
  const { audio, billingApi, db, focusReturn } = Route.useRouteContext();
  const navigate = useNavigate();
  const isFromLanding = useRouterState({
    select: ({ location }) => location.state.fromLanding === true,
  });
  const opener = useOpener(focusReturn, "landing-go-on");
  const openConversation = useOpenConversation();
  const hydrated = useHydrated();
  const { voice, hasStarted } = useLearner(db);

  useEffect(() => {
    if (hydrated && hasStarted) void navigate({ to: "/", replace: true });
  }, [hasStarted, hydrated, navigate]);

  return (
    <ChoicePage
      phrase={landing.phrase}
      voice={voice}
      audio={audio}
      onChoose={db.learner.chooseFirst}
      onGoOn={async (chosen) => {
        const isOpen =
          billingApi.session.read() === null &&
          landing.hasConversation &&
          (await openConversation({
            phrase: landing.phrase,
            voice: chosen,
            way: isFromLanding ? "choice" : "start",
            opener: "landing-go-on",
          }));
        if (!isOpen) db.learner.start();
      }}
      goOnRef={opener.ref}
    />
  );
}
