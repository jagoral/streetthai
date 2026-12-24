import { phraseGate, type TopicPhrase } from "@streetthai/content";
import { createFileRoute, getRouteApi, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAccess } from "../billing/access-store.ts";
import { PhraseCardScreen } from "../features/phrases/phrase-card-screen.tsx";
import type { PhraseNeighbours } from "../features/phrases/phrase-swipe.tsx";
import { usePhraseVoices } from "../features/phrases/phrase-voices.tsx";
import { listSearch } from "../features/saved/list-search.ts";
import { openRowBeside } from "../features/saved/saved-rows.ts";
import { useSavedHere } from "../features/saved/use-saved.tsx";

export const Route = createFileRoute("/phrases/$id/")({ component: PhraseCardPage });

const phrase = getRouteApi("/phrases/$id");

function PhraseCardPage() {
  const { card } = phrase.useLoaderData();
  const { audio, slower, listScroll } = Route.useRouteContext();
  const voices = usePhraseVoices();
  const saved = useSavedHere();
  const { list } = saved;
  const navigate = useNavigate();
  return (
    <PhraseCardScreen
      key={card.id}
      card={card}
      audio={audio}
      slower={slower}
      voices={voices}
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
      onBack={() => listScroll.returnTo(list ?? "phrases")}
    />
  );
}

/** The phrases beside this one in the list, as far as the learner may open them. */
function useNeighbours(): PhraseNeighbours {
  const { card, items } = phrase.useLoaderData();
  const { access: store, content } = Route.useRouteContext();
  const access = useAccess(store);
  const { list, walk } = useSavedHere();
  const [cards, setCards] = useState<readonly TopicPhrase[]>([]);

  useEffect(() => {
    void content.listPhrases().then(setCards);
  }, [content]);

  if (list === "saved") {
    const beside = (step: 1 | -1) => {
      const row = openRowBeside(walk, card.id, step, access);
      return cards.find(({ id }) => id === row?.id);
    };
    return { previous: beside(-1), next: beside(1) };
  }
  const at = items.findIndex(({ id }) => id === card.id);
  const openAt = (index: number) => {
    const id = items[index]?.id;
    const found = cards.find((other) => other.id === id);
    return found !== undefined && phraseGate(found, access) === "open" ? found : undefined;
  };
  return { previous: openAt(at - 1), next: openAt(at + 1) };
}
