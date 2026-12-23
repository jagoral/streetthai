import { Link, Outlet, createFileRoute, notFound } from "@tanstack/react-router";
import { AppShell, BodyText } from "../components/app-shell.tsx";
import { useLearnerVoice } from "../features/learner/use-learner-voice.ts";
import { PhraseVoicesProvider } from "../features/phrases/phrase-voices.tsx";

export const Route = createFileRoute("/phrases/$id")({
  loader: async ({ params, context }) => {
    const card = await context.content.getPhrase(params.id);
    if (card === undefined) throw notFound();
    return card;
  },
  component: PhrasePages,
  notFoundComponent: PhraseNotFound,
});

function PhrasePages() {
  const card = Route.useLoaderData();
  const { db } = Route.useRouteContext();
  const voice = useLearnerVoice(db);
  return (
    <PhraseVoicesProvider key={card.id} learnerVoice={voice}>
      <Outlet />
    </PhraseVoicesProvider>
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
