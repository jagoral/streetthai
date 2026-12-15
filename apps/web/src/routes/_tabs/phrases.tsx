import { createFileRoute } from "@tanstack/react-router";
import { PhraseList } from "../../components/phrase-list.tsx";

export const Route = createFileRoute("/_tabs/phrases")({
  component: PhrasesPage,
});

function PhrasesPage() {
  const { content } = Route.useRouteContext();
  return <PhraseList phrases={content.phrases} />;
}
