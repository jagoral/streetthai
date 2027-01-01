import { stallTopic } from "@streetthai/content";
import { createFileRoute, redirect, useHydrated } from "@tanstack/react-router";
import { ScreenFrame } from "../components/screen-frame.tsx";
import { AskPoliteWord } from "../features/learner/ask-polite-word.tsx";
import { useLearnerVoice } from "../features/learner/use-learner-voice.ts";
import { stallTitle } from "../features/stall/stall-title.ts";
import { StallTalk } from "../features/stall/stall-talk.tsx";
import { useStallPage } from "../features/stall/use-stall-page.ts";
import { metIds } from "../features/topics/opened-phrases.ts";
import { pageTitle } from "../lib/page-title.ts";
import { useIsDesktop } from "../stage/stage-window.ts";

export const Route = createFileRoute("/stall")({
  loader: async ({ context: { content } }) => {
    const talk = await content.getStallTalk();
    if (talk === undefined)
      throw redirect({ to: "/topics/$id", params: { id: stallTopic }, replace: true });
    return { talk };
  },
  staleTime: Number.POSITIVE_INFINITY,
  head: () => pageTitle(stallTitle),
  component: StallPage,
});

function StallPage() {
  const isHydrated = useHydrated();
  if (!isHydrated)
    return (
      <ScreenFrame slot="stall-talk">
        <h1 aria-busy="true" className="sr-only">
          {stallTitle}
        </h1>
      </ScreenFrame>
    );
  return (
    <>
      <AskPoliteWord />
      <Stall />
    </>
  );
}

function Stall() {
  const { talk } = Route.useLoaderData();
  const { audio, conversationStore, db, places, stallVisits } = Route.useRouteContext();
  const leave = useStallPage();
  return (
    <StallTalk
      talk={talk}
      met={metIds(places.read())}
      countryId={conversationStore.read().country}
      visits={stallVisits}
      voice={useLearnerVoice(db)}
      random={random}
      audio={audio}
      isWide={useIsDesktop()}
      onLeave={leave}
    />
  );
}

const random = () => Math.random();
