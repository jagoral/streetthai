import { phraseGate, type WholeWordSet } from "@streetthai/content";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useMemo } from "react";
import { EarlyTapSound, useEarlyTap } from "../audio/early-tap-sound.tsx";
import { useAccess } from "../billing/access-store.ts";
import { useTopicAccess } from "../billing/last-access.ts";
import { useLearner, useLearnerVoice } from "../features/learner/use-learner-voice.ts";
import { useReturnToRow } from "../features/phrases/also-say.tsx";
import type { RowCard } from "../features/phrases/phrase-row.tsx";
import { pricesSet } from "../features/price-drill/prices-words.ts";
import { readSetSearch } from "../features/saved/list-search.parse.ts";
import { useSetOrigin } from "../features/saved/use-list-name.ts";
import { unpackCard } from "../features/topics/packed-cards.ts";
import { phrasesOf } from "../features/topics/topic-words.ts";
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
    const set = context.content.wordSets.find(({ id }) => id === params.id);
    if (set === undefined) throw notFound();
    const [{ wordSets }, words] = await Promise.all([
      context.content.loadLists(),
      loadFirstWords(context, set),
    ]);
    return { set: wordSets.find(({ id }) => id === params.id), words };
  },
  head: ({ params, match }) =>
    pageTitle(match.context.content.wordSets.find(({ id }) => id === params.id)?.title),
  component: WordSetPage,
});

function WordSetPage() {
  const { id } = Route.useParams();
  const { db, numbersFirst } = Route.useRouteContext();
  useEarlyTap(useLearner(db).isKnown || undefined);
  const { set } = Route.useLoaderData();
  useEffect(() => {
    if (id === pricesSet) numbersFirst.set(false);
  }, [id, numbersFirst]);
  if (set === undefined) throw notFound();
  return (
    <>
      <EarlyTapSound />
      <ByWidth
        phone={<WordSetOnPhone key={id} set={set} />}
        desktop={<OpenOnDesktop key={id} set={set} />}
      />
    </>
  );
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
  set: WholeWordSet;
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
