import { createFileRoute, useHydrated } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { TalkScreen } from "../features/daily-talk/talk-screen.tsx";
import { AskPoliteWord } from "../features/learner/ask-polite-word.tsx";
import { loadTalk } from "../features/talk-page/load-talk.ts";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/new_/talk")({
  head: () => pageTitle("Daily talk"),
  component: TalkRoute,
});

function TalkRoute() {
  return useHydrated() ? (
    <Suspense fallback={<Waiting />}>
      <AskPoliteWord />
      <TalkOpen />
    </Suspense>
  ) : (
    <Waiting />
  );
}

function Waiting() {
  return (
    <TalkScreen ground="stairs">
      <h1 aria-busy="true" className="sr-only">
        Daily talk
      </h1>
    </TalkScreen>
  );
}

const TalkOpen = lazy(async () => ({ default: await loadTalk() }));
