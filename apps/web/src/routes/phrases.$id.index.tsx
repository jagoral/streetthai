import { phraseGate, type TopicPhrase } from "@streetthai/content";
import { createFileRoute, getRouteApi, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAccess } from "../billing/access-store.ts";
import { PhraseCardScreen } from "../features/phrases/phrase-card-screen.tsx";
import type { PhraseNeighbours } from "../features/phrases/phrase-swipe.tsx";
import { usePhraseVoices } from "../features/phrases/phrase-voices.tsx";

export const Route = createFileRoute("/phrases/$id/")({ component: PhraseCardPage });

const phrase = getRouteApi("/phrases/$id");

function PhraseCardPage() {
  const { card } = phrase.useLoaderData();
  const { audio, slower } = Route.useRouteContext();
  const voices = usePhraseVoices();
  const navigate = useNavigate();
  return (
    <PhraseCardScreen
      key={card.id}
      card={card}
      audio={audio}
      slower={slower}
      voices={voices}
      neighbours={useNeighbours()}
      onOpen={({ id }) => void navigate({ to: "/phrases/$id", params: { id }, replace: true })}
    />
  );
}

/** The phrases beside this one in the list, as far as the learner may open them. */
function useNeighbours(): PhraseNeighbours {
  const { card, items } = phrase.useLoaderData();
  const { access: store, content } = Route.useRouteContext();
  const access = useAccess(store);
  const [cards, setCards] = useState<readonly TopicPhrase[]>([]);

  useEffect(() => {
    void content.listPhrases().then(setCards);
  }, [content]);

  const at = items.findIndex(({ id }) => id === card.id);
  const openAt = (index: number) => {
    const id = items[index]?.id;
    const found = cards.find((other) => other.id === id);
    return found !== undefined && phraseGate(found, access) === "open" ? found : undefined;
  };
  return { previous: openAt(at - 1), next: openAt(at + 1) };
}
