import { stallTopic } from "@streetthai/content";
import { createFileRoute, redirect, useHydrated } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import type { Place } from "../features/conversation/conversation-places.ts";
import { ConversationScreen } from "../features/conversation/conversation-screen.tsx";
import { useLearnerVoice } from "../features/learner/use-learner-voice.ts";
import { stallTitle } from "../features/conversation/conversation-title.ts";
import { roundFrom } from "../features/stall/first-round.ts";
import { useStallPage } from "../features/stall/use-stall-page.ts";
import { pageTitle } from "../lib/page-title.ts";
import { ByWidth } from "../stage/by-width.tsx";

export const Route = createFileRoute("/stall")({
  validateSearch: z.object({
    price: z.literal("curves").optional().catch(undefined),
    from: z.literal("price").optional().catch(undefined),
    round: z.number().optional().catch(undefined),
  }),
  loader: async ({ context: { content } }) => {
    const talk = await content.getStallTalk();
    if (talk === undefined)
      throw redirect({ to: "/topics/$id", params: { id: stallTopic }, replace: true });
    return { talk };
  },
  staleTime: Number.POSITIVE_INFINITY,
  head: () => pageTitle(stallTitle),
  component: StallOnAnyScreen,
});

function StallOnAnyScreen() {
  return <ByWidth phone={<Stall isWide={false} />} desktop={<Stall isWide />} />;
}

interface StallProps {
  isWide: boolean;
}

function Stall({ isWide }: StallProps) {
  const { talk } = Route.useLoaderData();
  const { audio, db } = Route.useRouteContext();
  const { price, from, round } = Route.useSearch();
  const leave = useStallPage();
  const isHydrated = useHydrated();
<<<<<<< HEAD
  const opensPrice = isHydrated && from === "price";
  const [firstRound] = useState(() =>
    isHydrated ? Math.floor(Math.random() * talk.prices.length) : 0,
  );
=======
  const [firstRound] = useState(() => roundFrom(random, talk));
>>>>>>> feat/drinks-stall
  return (
    <ConversationScreen
      key={opensPrice ? "price" : "talk"}
      conversation={talk}
      voice={useLearnerVoice(db)}
      audio={audio}
      isWide={isWide}
      isSettled={isHydrated}
      firstPlace={opensPrice ? priceLine : firstLine}
      firstRound={round ?? firstRound}
      showsPriceCurves={price === "curves"}
      onLeave={leave}
      onSkip={leave}
      onDone={leave}
    />
  );
}

const firstLine: Place = { part: "stall", key: "own-to-go" };
<<<<<<< HEAD
const priceLine: Place = { part: "stall", key: "own-ask-price" };
=======

const random = () => Math.random();
>>>>>>> feat/drinks-stall
