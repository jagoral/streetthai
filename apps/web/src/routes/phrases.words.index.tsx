import { createFileRoute, redirect } from "@tanstack/react-router";
import { useLayoutEffect } from "react";
import { useAccess } from "../billing/access-store.ts";
import { useListAccess } from "../billing/last-access.ts";
import type { RowCard } from "../features/phrases/phrase-row.tsx";
import { WordSetOnDesktop } from "../features/words/word-set-on-desktop.tsx";
import { wordsList, wordsTitle } from "../features/words/set-words.ts";
import { useFoundWordsSource } from "../features/words/use-found-words-source.ts";
import { wordSections } from "../features/words/word-sections.ts";
import { WordsScreen } from "../features/words/words-screen.tsx";
import { ByWidth } from "../stage/by-width.tsx";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/phrases/words/")({
  loader: ({ context: { content } }) => {
    if (content.wordSets.length === 0) throw redirect({ to: "/phrases", replace: true });
  },
  head: () => pageTitle(wordsTitle),
  component: WordsPage,
});

function WordsPage() {
  return <ByWidth phone={<WordsOnPhone />} desktop={<WordsOnDesktop />} />;
}

/** Opens the set that was open last, or the first one. */
function WordsOnDesktop() {
  const { access, content, lastAccess, stage } = Route.useRouteContext();
  const known = useListAccess(useAccess(access), lastAccess);
  const [first] = wordSections(content.wordSets, content.topics, known).flatMap(({ sets }) => sets);
  const last = stage.lastOpen.get(wordsList);
  const set = content.wordSets.find(({ id }) => id === last) ?? first;
  return set && <WordSetOnDesktop key={set.id} set={set} first={noWords} />;
}

const noWords: readonly RowCard[] = [];

function WordsOnPhone() {
  const { access, content, focusReturn, lastAccess, listScroll, stage } = Route.useRouteContext();
  useLayoutEffect(() => listScroll.follow(wordsList), [listScroll]);
  return (
    <WordsScreen
      sets={content.wordSets}
      access={useListAccess(useAccess(access), lastAccess)}
      topics={content.topics}
      memory={stage}
      source={useFoundWordsSource()}
      focusReturn={focusReturn}
      onBack={() => listScroll.returnTo("phrases")}
    />
  );
}
