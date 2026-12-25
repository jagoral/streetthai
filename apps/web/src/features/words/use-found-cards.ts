import type { ContentCatalog } from "@streetthai/content";
import { useCallback, useEffect, useState } from "react";
import type { Clock } from "../../billing/clock.ts";
import { CARDS_TIMEOUT_MS } from "../phrases/phrase-cards.ts";
import type { RowCard } from "../phrases/phrase-row.tsx";

export interface FoundCardsOptions {
  readonly content: Pick<ContentCatalog, "loadWordSet">;
  readonly clock: Pick<Clock, "sleep">;
  /** The open sets with a word that was found. */
  readonly setIds: readonly string[];
}

export interface FoundCards {
  /** The Thai of the words that came, by their ids. */
  readonly cards: ReadonlyMap<string, RowCard>;
  /** The sets that did not come within five seconds. They may still come. */
  readonly failed: ReadonlySet<string>;
  readonly retry: () => void;
}

/** Loads the sets that hold the words that were found. What has come stays while the Learner types on. */
export function useFoundCards({ content, clock, setIds }: FoundCardsOptions): FoundCards {
  const [loaded, setLoaded] = useState<Loaded>({ cards: new Map(), sets: new Set() });
  const [late, setLate] = useState<ReadonlySet<string>>(new Set());
  const [tries, setTries] = useState(0);
  const wanted = setIds.join(" ");

  useEffect(() => {
    let isCurrent = true;
    for (const setId of wanted.split(" ").filter((id) => id !== "")) {
      const fail = () => {
        if (isCurrent) setLate((last) => new Set(last).add(setId));
      };
      void content.loadWordSet(setId).then((words = []) => {
        setLoaded(({ cards, sets }) => ({
          cards: new Map([...cards, ...words.map((card) => [card.id, card] as const)]),
          sets: new Set(sets).add(setId),
        }));
      }, fail);
      void clock.sleep(CARDS_TIMEOUT_MS).then(fail);
    }
    return () => {
      isCurrent = false;
    };
  }, [clock, content, tries, wanted]);

  const retry = useCallback(() => {
    setLate(new Set());
    setTries((count) => count + 1);
  }, []);
  return {
    cards: loaded.cards,
    failed: new Set(setIds.filter((id) => late.has(id) && !loaded.sets.has(id))),
    retry,
  };
}

interface Loaded {
  readonly cards: ReadonlyMap<string, RowCard>;
  readonly sets: ReadonlySet<string>;
}
