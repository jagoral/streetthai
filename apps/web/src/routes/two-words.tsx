import { createFileRoute, redirect } from "@tanstack/react-router";
import { useCallback } from "react";
import { useLearnerVoice } from "../features/learner/use-learner-voice.ts";
import { twoWordsTitle } from "../features/two-words/two-words-copy.ts";
import { loadSpokenLibraries } from "../features/two-words/two-words-library.ts";
import { TwoWordsScreen } from "../features/two-words/two-words-screen.tsx";
import styles from "../features/two-words/two-words.css?url";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/two-words")({
  loader: async ({ context: { content } }) => {
    const libraries = await loadSpokenLibraries(content);
    if (libraries === undefined) throw redirect({ to: "/", replace: true });
    return { libraries };
  },
  head: () => ({
    ...pageTitle(twoWordsTitle),
    links: [{ rel: "stylesheet", href: styles }],
  }),
  staleTime: Number.POSITIVE_INFINITY,
  component: TwoWordsPage,
});

function TwoWordsPage() {
  const { libraries } = Route.useLoaderData();
  const { db } = Route.useRouteContext();
  const voice = useLearnerVoice(db);
  const navigate = Route.useNavigate();
  const close = useCallback(() => void navigate({ to: "/" }), [navigate]);
  return (
    <TwoWordsScreen
      key={voice}
      libraries={libraries}
      voice={voice}
      random={Math.random}
      onClose={close}
    />
  );
}
