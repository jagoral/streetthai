import { phraseGate, type WordSetSummary } from "@streetthai/content";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { useLayoutEffect, useMemo } from "react";
import { useAccess } from "../billing/access-store.ts";
import { useTopicAccess } from "../billing/last-access.ts";
import { useLearnerVoice } from "../features/learner/use-learner-voice.ts";
import { useReturnToRow } from "../features/phrases/also-say.tsx";
import type { RowCard } from "../features/phrases/phrase-row.tsx";
import { pricesSet } from "../features/price-drill/prices-words.ts";
import { readSetSearch } from "../features/saved/list-search.parse.ts";
import { useSetOrigin } from "../features/saved/use-list-name.ts";
import { unpackCard } from "../features/topics/packed-cards.ts";
import { phrasesOf } from "../features/topics/topic-words.ts";
import { SampleSwitch } from "../features/words/moving/sample-switch.tsx";
import { phraseBehind } from "../features/words/phrase-words.ts";
import { wordsList, wordsOf } from "../features/words/set-words.ts";
import { loadFirstWords, useSetWords } from "../features/words/use-set-words.ts";
import { WordSetOnDesktop } from "../features/words/word-set-on-desktop.tsx";
import { WordSetScreen } from "../features/words/word-set-screen.tsx";
import { ByWidth } from "../stage/by-width.tsx";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/phrases/words/$id")({
  validateSearch: readSetSearch,
  loader: async ({ params, context }) => {
    const set = openSample(context.content.wordSets.find(({ id }) => id === params.id));
    if (set === undefined) throw notFound();
    return { words: await loadFirstWords(context, set) };
  },
  head: ({ params, match }) =>
    pageTitle(match.context.content.wordSets.find(({ id }) => id === params.id)?.title),
  component: WordSetPage,
});

function WordSetPage() {
  const { id } = Route.useParams();
  const { wordSets } = Route.useRouteContext().content;
  const set = useMemo(() => openSample(wordSets.find((one) => one.id === id)), [id, wordSets]);
  if (set === undefined) throw notFound();
  return (
    <>
      <ByWidth
        phone={<WordSetOnPhone key={id} set={set} />}
        desktop={<OpenOnDesktop key={id} set={set} />}
      />
      {id === "size-weight-age-speed" && <SampleSwitch />}
    </>
  );
}

// SHORTCUT: opens one set without the Thailand Pass, so that everyone can try the moving words; delete before a merge.
function openSample(set: WordSetSummary | undefined): WordSetSummary | undefined {
  return set?.id === "size-weight-age-speed" ? { ...set, access: "free" } : set;
}

/** The words that came with the page. */
function useFirstWords(): readonly RowCard[] {
  const { words } = Route.useLoaderData();
  return useMemo(() => words.map(unpackCard), [words]);
}

function OpenOnDesktop({ set }: OpenSetProps) {
  return <WordSetOnDesktop set={set} first={useFirstWords()} />;
}

interface OpenSetProps {
  set: WordSetSummary;
}

function WordSetOnPhone({ set }: OpenSetProps) {
  const {
    access: store,
    audio,
    clock,
    content,
    db,
    englishFirst,
    focusReturn,
    lastAccess,
    listScroll,
    stage,
  } = Route.useRouteContext();
  const access = useAccess(store);
  const from = useSetOrigin();
  const phrase = phraseBehind(content, set.id, from);
  useReturnToRow(phrase, stage);
  const first = useFirstWords();
  useLayoutEffect(() => listScroll.follow(wordsOf(set.id)), [listScroll, set.id]);
  return (
    <WordSetScreen
      set={set}
      from={from}
      topic={content.topics.find(({ id }) => id === set.topicId)}
      phrase={phrase}
      hasPrices={set.id === pricesSet && content.priceCount > 0}
      words={useSetWords({
        content,
        clock,
        setId: set.id,
        first,
        isOpen: phraseGate(set, access) === "open",
      })}
      access={useTopicAccess(access, lastAccess)}
      audio={audio}
      clock={clock}
      englishFirst={englishFirst}
      voice={useLearnerVoice(db)}
      focusReturn={focusReturn}
      onBack={() => {
        if (phrase === undefined) {
          listScroll.returnTo(from === "topic" ? phrasesOf(set.topicId) : wordsList);
        } else stage.returnsTo = { id: phrase.id, step: undefined };
      }}
    />
  );
}
