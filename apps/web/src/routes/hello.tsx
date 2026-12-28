import { createFileRoute, redirect } from "@tanstack/react-router";
import { ConversationScreen } from "../features/conversation/conversation-screen.tsx";
import { useConversationPage } from "../features/conversation/use-conversation-page.ts";
import { useLearnerVoice } from "../features/learner/use-learner-voice.ts";
import { WordlessMark } from "../features/landing/landing-marks.tsx";
import { RoomMark } from "../features/sounds/room-mark.tsx";
import { PlaceMark } from "../features/steps/place-mark.tsx";
import { ByWidth } from "../stage/by-width.tsx";
import { conversationTitle } from "../features/conversation/conversation-title.ts";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/hello")({
  loader: async ({ context: { content } }) => {
    const conversation = await content.getFirstConversation();
    if (conversation === undefined) throw redirect({ to: "/", replace: true });
    return { conversation };
  },
  staleTime: Number.POSITIVE_INFINITY,
  head: () => pageTitle(conversationTitle),
  component: ConversationOnAnyScreen,
});

function ConversationOnAnyScreen() {
  return (
    <>
      <WordlessMark />
      <PlaceMark />
      <RoomMark />
      <ByWidth phone={<Conversation isWide={false} />} desktop={<Conversation isWide />} />
    </>
  );
}

interface ConversationProps {
  isWide: boolean;
}

function Conversation({ isWide }: ConversationProps) {
  const { conversation } = Route.useLoaderData();
  const { audio, db } = Route.useRouteContext();
  const {
    key,
    visit,
    opensAt,
    isGreeted,
    leavesFromLines,
    isIntroduction,
    choices,
    keepPlace,
    stepBack,
    keepChoices,
    leave,
    finish,
    skip,
  } = useConversationPage();
  const voice = useLearnerVoice(db);
  return (
    <ConversationScreen
      key={key}
      conversation={conversation}
      voice={voice}
      audio={audio}
      isWide={isWide}
      isSettled={opensAt !== undefined}
      {...(opensAt === undefined
        ? {}
        : {
            isGreeted,
            leavesFromLines,
            isIntroduction,
            visit,
            firstPlace: opensAt,
            firstChoices: choices,
            onPlace: keepPlace,
            onStepBack: stepBack,
            onChoices: keepChoices,
          })}
      onLeave={leave}
      onSkip={skip}
      onDone={finish}
    />
  );
}
