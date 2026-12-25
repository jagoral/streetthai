import { createFileRoute, redirect } from "@tanstack/react-router";
import { useLayoutEffect } from "react";
import { useAccess } from "../billing/access-store.ts";
import { useListAccess } from "../billing/last-access.ts";
import { wordsList } from "../features/words/set-words.ts";
import { WordsScreen } from "../features/words/words-screen.tsx";

export const Route = createFileRoute("/phrases/words/")({
  loader: ({ context: { content } }) => {
    if (content.wordSets.length === 0) throw redirect({ to: "/phrases", replace: true });
  },
  component: WordsPage,
});

function WordsPage() {
  const { access, content, focusReturn, lastAccess, listScroll } = Route.useRouteContext();
  useLayoutEffect(() => listScroll.follow(wordsList), [listScroll]);
  return (
    <WordsScreen
      sets={content.wordSets}
      access={useListAccess(useAccess(access), lastAccess)}
      focusReturn={focusReturn}
      onBack={() => listScroll.returnTo("phrases")}
    />
  );
}
