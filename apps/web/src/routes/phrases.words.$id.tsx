import { phraseGate, type WordSetSummary } from "@streetthai/content";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { useLayoutEffect, useMemo } from "react";
import { useAccess } from "../billing/access-store.ts";
import { useTopicAccess } from "../billing/last-access.ts";
import { useLearnerVoice } from "../features/learner/use-learner-voice.ts";
import { pricesSet } from "../features/price-drill/prices-words.ts";
import { readSetSearch } from "../features/saved/list-search.parse.ts";
import { useSetOrigin } from "../features/saved/use-list-name.ts";
import { unpackCard } from "../features/topics/packed-cards.ts";
import { phrasesOf } from "../features/topics/topic-words.ts";
import { wordsList, wordsOf } from "../features/words/set-words.ts";
import { loadFirstWords, useSetWords } from "../features/words/use-set-words.ts";
import { WordSetScreen } from "../features/words/word-set-screen.tsx";

export const Route = createFileRoute("/phrases/words/$id")({
  validateSearch: readSetSearch,
  loader: async ({ params, context }) => {
    const set = context.content.wordSets.find(({ id }) => id === params.id);
    if (set === undefined) throw notFound();
    return { words: await loadFirstWords(context, set) };
  },
  component: WordSetPage,
});

function WordSetPage() {
  const { id } = Route.useParams();
  const set = Route.useRouteContext().content.wordSets.find((one) => one.id === id);
  if (set === undefined) throw notFound();
  return <OpenWordSet key={id} set={set} />;
}

interface OpenWordSetProps {
  set: WordSetSummary;
}

function OpenWordSet({ set }: OpenWordSetProps) {
  const { words } = Route.useLoaderData();
  const {
    access: store,
    audio,
    clock,
    content,
    db,
    focusReturn,
    lastAccess,
    listScroll,
  } = Route.useRouteContext();
  const access = useAccess(store);
  const from = useSetOrigin();
  const first = useMemo(() => words.map(unpackCard), [words]);
  useLayoutEffect(() => listScroll.follow(wordsOf(set.id)), [listScroll, set.id]);
  return (
    <WordSetScreen
      set={set}
      from={from}
      topic={content.topics.find(({ id }) => id === set.topicId)}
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
      voice={useLearnerVoice(db)}
      focusReturn={focusReturn}
      onBack={() => listScroll.returnTo(from === "topic" ? phrasesOf(set.topicId) : wordsList)}
    />
  );
}
