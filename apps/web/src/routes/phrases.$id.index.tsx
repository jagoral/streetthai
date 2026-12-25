import { phraseGate } from "@streetthai/content";
import { createFileRoute, getRouteApi, useNavigate } from "@tanstack/react-router";
import { useAccess } from "../billing/access-store.ts";
import { PhraseCardScreen } from "../features/phrases/phrase-card-screen.tsx";
import type { PhraseNeighbours } from "../features/phrases/phrase-swipe.tsx";
import { usePhraseCards } from "../features/phrases/use-phrase-cards.ts";
import { usePhraseVoices } from "../features/phrases/phrase-voices.tsx";
import { listSearch } from "../features/saved/list-search.ts";
import { openRowBeside } from "../features/saved/saved-rows.ts";
import { useSetBehind } from "../features/saved/use-list-name.ts";
import { useSavedHere } from "../features/saved/use-saved.tsx";
import { phrasesOf } from "../features/topics/topic-words.ts";
import { wordsOf } from "../features/words/set-words.ts";

export const Route = createFileRoute("/phrases/$id/")({ component: PhraseCardPage });

const phrase = getRouteApi("/phrases/$id");

function PhraseCardPage() {
  const { card } = phrase.useLoaderData();
  const { audio, content, slower, stage, listScroll } = Route.useRouteContext();
  const voices = usePhraseVoices();
  const saved = useSavedHere();
  const { list } = saved;
  const navigate = useNavigate();
  const set = useSetBehind(content.wordSets);
  const topic = content.topics.find(({ id }) => id === card.topicId);
  if (topic === undefined) return null;
  return (
    <PhraseCardScreen
      key={card.id}
      card={card}
      topic={topic}
      set={set}
      audio={audio}
      slower={slower}
      voices={voices}
      memory={stage}
      neighbours={useNeighbours()}
      onOpen={({ id }) =>
        void navigate({
          to: "/phrases/$id",
          params: { id },
          search: listSearch(list),
          replace: true,
        })
      }
      saved={saved}
      onBack={() =>
        listScroll.returnTo(list ?? (set === undefined ? phrasesOf(topic.id) : wordsOf(set.id)))
      }
    />
  );
}

/** The phrases beside this one in its Topic, or in Saved, as far as the learner may open them. */
function useNeighbours(): PhraseNeighbours {
  const { card } = phrase.useLoaderData();
  const { access: store, clock, content } = Route.useRouteContext();
  const access = useAccess(store);
  const { list, walk } = useSavedHere();
  const items = content.phrases.filter(({ topicId }) => topicId === card.topicId);
  const beside = (step: 1 | -1): string | undefined => {
    if (list === "saved") return openRowBeside(walk, card.id, step, access)?.id;
    const item = items[items.findIndex(({ id }) => id === card.id) + step];
    return item !== undefined && phraseGate(item, access) === "open" ? item.id : undefined;
  };
  const previous = beside(-1);
  const next = beside(1);
  const { cardOf } = usePhraseCards(
    content,
    [previous, next].filter((id) => id !== undefined),
    clock,
  );
  return {
    previous: previous === undefined ? undefined : cardOf(previous),
    next: next === undefined ? undefined : cardOf(next),
  };
}
