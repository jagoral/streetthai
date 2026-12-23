import { createFileRoute } from "@tanstack/react-router";
import { useAccess } from "../../billing/access-store.ts";
import { useLearnerVoice } from "../../features/learner/use-learner-voice.ts";
import { PhraseList } from "../../features/phrases/phrase-list.tsx";

export const Route = createFileRoute("/_tabs/phrases")({
  loader: ({ context }) => context.content.listPhrases(),
  component: PhrasesPage,
});

function PhrasesPage() {
  const phrases = Route.useLoaderData();
  const { access, audio, db, focusReturn } = Route.useRouteContext();
  const voice = useLearnerVoice(db);
  return (
    <PhraseList
      phrases={phrases}
      audio={audio}
      voice={voice}
      access={useAccess(access)}
      focusReturn={focusReturn}
    />
  );
}
