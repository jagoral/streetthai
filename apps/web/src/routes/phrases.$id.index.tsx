import { phraseGate } from "@streetthai/content";
import { createFileRoute, getRouteApi, useNavigate } from "@tanstack/react-router";
import { useAccess } from "../billing/access-store.ts";
import { PhraseCardScreen } from "../features/phrases/phrase-card-screen.tsx";
import type { PhraseNeighbours } from "../features/phrases/phrase-swipe.tsx";
import { phraseListItems } from "../features/phrases/phrase-rows.ts";
import { usePhraseCards } from "../features/phrases/use-phrase-cards.ts";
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
  const { card } = phrase.useLoaderData();
  const { access: store, clock, content } = Route.useRouteContext();
  const access = useAccess(store);
  const items = phraseListItems(content.phrases);
  const at = items.findIndex(({ id }) => id === card.id);
  const openAt = (index: number) => {
    const item = items[index];
    return item !== undefined && phraseGate(item, access) === "open" ? item.id : undefined;
  };
  const previous = openAt(at - 1);
  const next = openAt(at + 1);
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
