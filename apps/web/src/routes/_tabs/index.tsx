import { createFileRoute } from "@tanstack/react-router";
import { useAccess } from "../../billing/access-store.ts";
import { loadHomeContent } from "../../features/home/home-content.ts";
import { HomeScreen } from "../../features/home/home-screen.tsx";
import { HomeStage } from "../../features/home/home-stage.tsx";
import { useLearnerVoiceChoice } from "../../features/learner/use-learner-voice.ts";
import { ByWidth } from "../../stage/by-width.tsx";

export const Route = createFileRoute("/_tabs/")({
  loader: ({ context }) => loadHomeContent(context.content),
  component: HomePage,
});

function HomePage() {
  const { audio, slower, db, content, places, access, clock, focusReturn, stage } =
    Route.useRouteContext();
  const { voice, choose } = useLearnerVoiceChoice(db);
  const source = {
    content,
    places,
    hasPaidAccess: useAccess(access)?.hasPaidAccess === true,
  };
  return (
    <ByWidth
      phone={<HomeScreen {...source} voice={voice} memory={stage} focusReturn={focusReturn} />}
      desktop={
        <HomeStage
          {...source}
          {...Route.useLoaderData()}
          clock={clock}
          audio={audio}
          slower={slower}
          voice={voice}
          onVoiceChange={choose}
        />
      }
    />
  );
}
