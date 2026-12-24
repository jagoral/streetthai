import type { ContentCatalog, TopicPhrase } from "@streetthai/content";
import type { Clock } from "../../billing/clock.ts";
import { PhraseList, type PhraseListProps } from "./phrase-list.tsx";
import { usePhraseCards } from "./use-phrase-cards.ts";

export interface PhrasesTabProps extends Omit<PhraseListProps, "phrases"> {
  content: ContentCatalog;
  /** The free cards, which come with the page. */
  free: readonly TopicPhrase[];
  clock: Pick<Clock, "sleep">;
}

/**
 * The Phrases tab on a phone. The cards of the Thailand Pass load once the app knows that the Learner
 * may open them, and stand in the list together. Until then the free phrases stand alone, as they do
 * while the app does not know the access.
 */
export function PhrasesTab({ content, free, clock, access, ...list }: PhrasesTabProps) {
  const isPaid = access?.hasPaidAccess === true;
  const pass = isPaid ? content.phrases.filter((phrase) => phrase.access === "pass") : [];
  const { cardOf, isWaiting } = usePhraseCards(
    content,
    pass.map(({ id }) => id),
    clock,
  );
  const freeCards = new Map(free.map((card) => [card.id, card]));
  return (
    <PhraseList
      phrases={content.phrases.map(
        (phrase) => freeCards.get(phrase.id) ?? cardOf(phrase.id) ?? phrase,
      )}
      access={isWaiting ? undefined : access}
      {...list}
    />
  );
}
