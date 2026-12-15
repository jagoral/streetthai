import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { AppShell, BodyText } from "../components/app-shell.tsx";
import { PhraseCardScreen } from "../components/phrase-card.tsx";

export const Route = createFileRoute("/phrases/$id")({
  loader: ({ params, context }) => {
    const card = context.content.phrases.find((phrase) => phrase.id === params.id);
    if (card === undefined) throw notFound();
    return card;
  },
  component: PhraseCardPage,
  notFoundComponent: PhraseNotFound,
});

function PhraseCardPage() {
  const card = Route.useLoaderData();
  const { audio } = Route.useRouteContext();
  return <PhraseCardScreen key={card.id} card={card} audio={audio} />;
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
