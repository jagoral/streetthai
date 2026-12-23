import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { AppShell, BodyText } from "../components/app-shell.tsx";
import { useLearnerVoice } from "../features/learner/use-learner-voice.ts";
import { PhraseCardScreen } from "../features/phrases/phrase-card-screen.tsx";

export const Route = createFileRoute("/phrases/$id")({
  loader: async ({ params, context }) => {
    const card = await context.content.getPhrase(params.id);
    if (card === undefined) throw notFound();
    return card;
  },
  component: PhraseCardPage,
  notFoundComponent: PhraseNotFound,
});

function PhraseCardPage() {
  const card = Route.useLoaderData();
  const { audio, slower, db } = Route.useRouteContext();
  const voice = useLearnerVoice(db);
  return (
    <PhraseCardScreen
      key={card.id}
      card={card}
      audio={audio}
      slower={slower}
      initialVoice={voice}
    />
  );
}

function PhraseNotFound() {
  return (
    <AppShell title="Phrase not found">
      <BodyText>This phrase is not in the app.</BodyText>
      <Link to="/phrases" className="text-ui-md font-medium underline underline-offset-4">
        Back to Phrases
      </Link>
    </AppShell>
  );
}
