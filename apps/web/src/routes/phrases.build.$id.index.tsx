import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { BuildUpScreen } from "../features/build-up/build-up-screen.tsx";
import { useBuildUpPage } from "../features/build-up/use-build-up-page.ts";
import { usePhraseVoices } from "../features/phrases/phrase-voices.tsx";
import { useSavedHere } from "../features/saved/use-saved.tsx";
import { phrasesOf } from "../features/topics/topic-words.ts";

export const Route = createFileRoute("/phrases/build/$id/")({ component: BuildUpOnPhone });

const pages = getRouteApi("/phrases/build/$id");

function BuildUpOnPhone() {
  const { buildUp } = pages.useLoaderData();
  const { audio, listScroll, slower } = Route.useRouteContext();
  const voices = usePhraseVoices();
  const { save } = useSavedHere();
  const { topic, key, opensAt, keepStep, openScene } = useBuildUpPage({ showsReplies: false });
  if (topic === undefined) return null;
  return (
    <BuildUpScreen
      key={key}
      buildUp={buildUp}
      topic={topic}
      audio={audio}
      slower={slower}
      voices={voices}
      save={save}
      isSettled={opensAt !== undefined}
      {...(opensAt === undefined ? {} : { opensAt, onStep: keepStep })}
      onDone={openScene}
      onBack={() => listScroll.returnTo(phrasesOf(topic.id))}
    />
  );
}
