import { createFileRoute, useHydrated, useNavigate } from "@tanstack/react-router";
import { lazy, Suspense, use, useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { useAccess } from "../billing/access-store.ts";
import { useListAccess } from "../billing/last-access.ts";
import { TalkScreen } from "../features/daily-talk/talk-screen.tsx";
import { AskPoliteWord } from "../features/learner/ask-polite-word.tsx";
import { useLearnerVoice } from "../features/learner/use-learner-voice.ts";
import { where } from "../features/three-places/where.ts";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/new_/talk")({
  head: () => pageTitle("Daily talk"),
  component: TalkRoute,
});

function TalkRoute() {
  const isHydrated = useHydrated();
  return isHydrated ? (
    <Suspense fallback={<Waiting />}>
      <AskPoliteWord />
      <DailyTalk />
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

function DailyTalk() {
  const { dailyTalk, content, audio, db, access, lastAccess, saved, conversationStore } =
    Route.useRouteContext();
  const { phrases } = useSyncExternalStore(saved.subscribe, saved.read, saved.read);
  const { country } = conversationStore.read();
  const navigate = useNavigate();
  const known = useListAccess(useAccess(access), lastAccess);
  useEffect(() => void saved.load(), [saved]);
  return (
    <TalkPage
      dailyTalk={use(dailyTalk())}
      content={content}
      audio={audio}
      voice={useLearnerVoice(db)}
      hasPass={known?.hasPaidAccess === true}
      saved={useMemo(() => phrases.map(({ id }) => id), [phrases])}
      country={country === "another" ? undefined : country}
      random={random}
      onLeave={useCallback(() => void navigate({ to: where.today }), [navigate])}
    />
  );
}

const TalkPage = lazy(async () => ({
  default: (await import("../features/talk-page/talk-page.tsx")).TalkPage,
}));

const random = () => Math.random();
