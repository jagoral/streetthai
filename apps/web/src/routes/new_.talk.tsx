import { createFileRoute, useHydrated } from "@tanstack/react-router";
import { lazy, Suspense, useState } from "react";
import { TalkScreen } from "../features/daily-talk/talk-screen.tsx";
import { talksDoneKey } from "../features/daily-talk/talks-done.ts";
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
      <AskAfterFirstVisit />
      <TalkOpen />
    </Suspense>
  ) : (
    <Waiting />
  );
}

/** Whoever has held no talk is led to *Today*, and their first visit asks for the word. */
function AskAfterFirstVisit() {
  const { openStorage } = Route.useRouteContext();
  const [hasTalked] = useState(() => {
    try {
      return openStorage().getItem(talksDoneKey) !== null;
    } catch {
      return false;
    }
  });
  return hasTalked && <AskPoliteWord />;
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
