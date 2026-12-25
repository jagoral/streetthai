import { createFileRoute, redirect } from "@tanstack/react-router";
import { useLayoutEffect } from "react";
import { useAccess } from "../billing/access-store.ts";
import { useListAccess } from "../billing/last-access.ts";
import { readSetSearch } from "../features/saved/list-search.parse.ts";
import { useSetOrigin } from "../features/saved/use-list-name.ts";
import type { RowCard } from "../features/phrases/phrase-row.tsx";
import { accessSections } from "../features/topics/access-sections.ts";
import { WordSetOnDesktop } from "../features/words/word-set-on-desktop.tsx";
import { wordsList } from "../features/words/set-words.ts";
import { WordsScreen } from "../features/words/words-screen.tsx";
import { ByWidth } from "../stage/by-width.tsx";

export const Route = createFileRoute("/phrases/words/")({
  validateSearch: readSetSearch,
  loader: ({ context: { content } }) => {
    if (content.wordSets.length === 0) throw redirect({ to: "/phrases", replace: true });
  },
  component: WordsPage,
});

function WordsPage() {
  return <ByWidth phone={<WordsOnPhone />} desktop={<WordsOnDesktop />} />;
}

/** Opens the set that was open last, or the first one. */
function WordsOnDesktop() {
  const { access, content, lastAccess, stage } = Route.useRouteContext();
  const known = useListAccess(useAccess(access), lastAccess);
  const [first] = accessSections(content.wordSets, known).flatMap(({ items }) => items);
  const last = stage.lastOpen.get(wordsList);
  const set = content.wordSets.find(({ id }) => id === last) ?? first;
  return set && <WordSetOnDesktop key={set.id} set={set} first={noWords} />;
}

const noWords: readonly RowCard[] = [];

function WordsOnPhone() {
  const { access, content, focusReturn, lastAccess, listScroll } = Route.useRouteContext();
  const from = useSetOrigin();
  useLayoutEffect(() => listScroll.follow(wordsList), [listScroll]);
  return (
    <WordsScreen
      sets={content.wordSets}
      access={useListAccess(useAccess(access), lastAccess)}
      from={from}
      focusReturn={focusReturn}
      onBack={() => listScroll.returnTo(from ?? "phrases")}
    />
  );
}
