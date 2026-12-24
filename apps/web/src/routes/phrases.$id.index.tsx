import type { PhraseCard } from "@streetthai/content";
import { useEffect, useState } from "react";
import { createFileRoute, getRouteApi, useNavigate } from "@tanstack/react-router";
import { PhraseCardScreen } from "../features/phrases/phrase-card-screen.tsx";
import { usePhraseVoices } from "../features/phrases/phrase-voices.tsx";

export const Route = createFileRoute("/phrases/$id/")({ component: PhraseCardPage });

const phrase = getRouteApi("/phrases/$id");

function PhraseCardPage() {
  const { card } = phrase.useLoaderData();
  const { audio, slower } = Route.useRouteContext();
  const voices = usePhraseVoices();
  const { content } = Route.useRouteContext();
  const navigate = useNavigate();
  const [cards, setCards] = useState<readonly PhraseCard[]>([]);
  useEffect(() => {
    void content
      .listPhrases()
      .then((all) => setCards(all.filter(({ access }) => access === "free")));
  }, [content]);
  const at = cards.findIndex(({ id }) => id === card.id);
  return (
    <PhraseCardScreen
      key={card.id}
      card={card}
      audio={audio}
      slower={slower}
      voices={voices}
      previous={at > 0 ? cards[at - 1] : undefined}
      next={at < 0 ? undefined : cards[at + 1]}
      onOpen={({ id }) => void navigate({ to: "/phrases/$id", params: { id }, replace: true })}
    />
  );
}
