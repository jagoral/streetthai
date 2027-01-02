import { createFileRoute, useHydrated, useNavigate } from "@tanstack/react-router";
import { lazy, Suspense, use, useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { TalkScreen } from "../features/daily-talk/talk-screen.tsx";
import { AskPoliteWord } from "../features/learner/ask-polite-word.tsx";
import { useLearnerVoice } from "../features/learner/use-learner-voice.ts";
import { where } from "../features/three-places/where.ts";
import { useOwnHash, useWayBack, type WayBack } from "../lib/came-from.tsx";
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
  const { dailyTalk, content, audio, db, saved, conversationStore } = Route.useRouteContext();
  const { phrases } = useSyncExternalStore(saved.subscribe, saved.read, saved.read);
  const { country } = conversationStore.read();
  const navigate = useNavigate();
  const talkAgain = useOwnHash() || undefined;
  const { link: back } = useWayBack(toToday);
  const leaveTo = talkAgain === undefined ? toToday.link : back;
  useEffect(() => void saved.load(), [saved]);
  return (
    <TalkPage
      key={talkAgain}
      talkAgain={talkAgain}
      dailyTalk={use(dailyTalk())}
      content={content}
      audio={audio}
      voice={useLearnerVoice(db)}
      saved={useMemo(() => phrases.map(({ id }) => id), [phrases])}
      country={country === "another" ? undefined : country}
      random={random}
      onLeave={useCallback(() => void navigate(leaveTo), [leaveTo, navigate])}
    />
  );
}

const TalkPage = lazy(async () => ({
  default: (await import("../features/talk-page/talk-page.tsx")).TalkPage,
}));

const toToday: WayBack = { name: "Today", link: { to: where.today } };

const random = () => Math.random();
