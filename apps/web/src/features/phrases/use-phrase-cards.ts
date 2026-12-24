import type { ContentCatalog, TopicPhrase } from "@streetthai/content";
import { useHydrated } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { Clock } from "../../billing/clock.ts";
import { CARDS_TIMEOUT_MS } from "./phrase-cards.ts";

export interface PhraseCards {
  /** The card, once its pack is loaded. */
  readonly cardOf: (id: string) => TopicPhrase | undefined;
  /** Whether a card may still come soon. After a failed load, or 5 seconds, a screen shows what it has. */
  readonly isWaiting: boolean;
  /** Asks for the missing cards again. */
  readonly retry: () => void;
}

/**
 * Loads the cards a screen needs beyond its route loader. Cards loaded before are there at once, but not
 * in the HTML of a page: the browser that takes it over has loaded none of them yet.
 */
export function usePhraseCards(
  content: ContentCatalog,
  ids: readonly string[],
  clock: Pick<Clock, "sleep">,
): PhraseCards {
  const hydrated = useHydrated();
  const wanted = ids.join(" ");
  const [tries, setTries] = useState(0);
  const [settled, setSettled] = useState<string | undefined>(undefined);
  const [late, setLate] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (wanted === "") return;
    let isCurrent = true;
    const loads = wanted.split(" ").map((id) => content.getPhrase(id));
    void Promise.allSettled(loads).then(() => {
      if (isCurrent) setSettled(wanted);
    });
    void clock.sleep(CARDS_TIMEOUT_MS).then(() => {
      if (isCurrent) setLate(wanted);
    });
    return () => {
      isCurrent = false;
      setSettled(undefined);
      setLate(undefined);
    };
  }, [clock, content, wanted, tries]);

  const cardOf = (id: string) => (hydrated ? content.peekPhrase(id) : undefined);
  const isMissing = ids.some((id) => cardOf(id) === undefined);
  return {
    cardOf,
    isWaiting: isMissing && settled !== wanted && late !== wanted,
    retry: () => setTries((count) => count + 1),
  };
}
