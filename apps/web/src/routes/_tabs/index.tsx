import { createFileRoute } from "@tanstack/react-router";
import { loadHomeContent } from "../../features/home/home-content.ts";
import { HomeScreen } from "../../features/home/home-screen.tsx";
import { HomeStage } from "../../features/home/home-stage.tsx";
import { useLearnerVoiceChoice } from "../../features/learner/use-learner-voice.ts";
import { ByWidth } from "../../stage/by-width.tsx";
import { useIsDesktop } from "../../stage/stage-window.ts";

export const Route = createFileRoute("/_tabs/")({
  loader: ({ context }) => loadHomeContent(context.content),
  component: HomePage,
});

function HomePage() {
  const content = Route.useLoaderData();
  const { audio, slower, db } = Route.useRouteContext();
  const { voice, choose } = useLearnerVoiceChoice(useIsDesktop() ? db : undefined);
  return (
    <ByWidth
      phone={<HomeScreen phrases={content.phrases} voice={voice} />}
      desktop={
        <HomeStage
          {...content}
          audio={audio}
          slower={slower}
          voice={voice}
          onVoiceChange={choose}
        />
      }
    />
  );
}
