import { createFileRoute, redirect } from "@tanstack/react-router";
import { ByWidth } from "../stage/by-width.tsx";
import type { ComponentType } from "react";
import { useLearnerVoice } from "../features/learner/use-learner-voice.ts";
import { PlaceMark } from "../features/steps/place-mark.tsx";
import { RoomMark } from "../features/sounds/room-mark.tsx";
import { SoundsScreen, type SoundsScreenProps } from "../features/sounds/sounds-screen.tsx";
import { SoundsStage } from "../features/sounds/sounds-stage.tsx";
import { useSoundsPage } from "../features/sounds/use-sounds-page.ts";
import { soundsTitle } from "../features/sounds/sounds-link.tsx";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/sounds")({
  loader: async ({ context: { content } }) => {
    const intro = await content.getSoundIntro();
    if (intro === undefined) throw redirect({ to: "/", replace: true });
    return { intro };
  },
  staleTime: Number.POSITIVE_INFINITY,
  head: () => pageTitle(soundsTitle),
  component: SoundsOnAnyScreen,
});

function SoundsOnAnyScreen() {
  return (
    <>
      <PlaceMark />
      <RoomMark />
      <ByWidth phone={<Sounds Screen={SoundsScreen} />} desktop={<Sounds Screen={SoundsStage} />} />
    </>
  );
}

interface SoundsProps {
  Screen: ComponentType<SoundsScreenProps>;
}

function Sounds({ Screen }: SoundsProps) {
  const { intro } = Route.useLoaderData();
  const { audio, db, slower } = Route.useRouteContext();
  const { key, opensAt, keepScreen, close, finish } = useSoundsPage();
  const voice = useLearnerVoice(db);
  return (
    <Screen
      key={key}
      intro={intro}
      voice={voice}
      audio={audio}
      slower={slower}
      isSettled={opensAt !== undefined}
      {...(opensAt === undefined ? {} : { firstScreen: opensAt.step, onScreen: keepScreen })}
      onClose={close}
      onDone={finish}
    />
  );
}
