import type { ContentCatalog } from "@streetthai/content";
import { useCallback, useEffect, useState } from "react";
import type { Clock } from "../../billing/clock.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { CARDS_TIMEOUT_MS } from "../phrases/phrase-cards.ts";
import type { RowCard } from "../phrases/phrase-row.tsx";

export interface FoundCardsOptions {
  readonly content: Pick<ContentCatalog, "loadWordSet">;
  readonly clock: Pick<Clock, "sleep">;
  /** Keeps the sets that came, so that the way back to the list shows them at once. */
  readonly memory: Pick<StageMemory, "foundSets">;
  /** The open sets with a word that was found. */
  readonly setIds: readonly string[];
}

export interface FoundCards {
  /** The Thai of the words that are here, by their ids. */
  readonly cards: ReadonlyMap<string, RowCard>;
  /** The sets that came after their words were shown, so that their Thai fades in. */
  readonly late: ReadonlySet<string>;
  /** The sets that did not come within five seconds. They may still come. */
  readonly failed: ReadonlySet<string>;
  readonly retry: () => void;
}

/** Loads the sets that hold the words that were found. What has come stays while the Learner types on. */
export function useFoundCards({
  content,
  clock,
  memory: { foundSets },
  setIds,
}: FoundCardsOptions): FoundCards {
  const [came, setCame] = useState<Arrivals>({ wanted: "", sets: new Set() });
  const [missing, setMissing] = useState<ReadonlySet<string>>(new Set());
  const [tries, setTries] = useState(0);
  const wanted = setIds.join(" ");

  useEffect(() => {
    let isCurrent = true;
    for (const setId of wanted.split(" ")) {
      if (setId === "" || foundSets.has(setId)) continue;
      const fail = () => {
        if (isCurrent) setMissing((last) => new Set(last).add(setId));
      };
      void content.loadWordSet(setId).then((words = []) => {
        foundSets.set(setId, words);
        setCame((last) => ({
          wanted,
          sets: new Set(last.wanted === wanted ? last.sets : []).add(setId),
        }));
      }, fail);
      void clock.sleep(CARDS_TIMEOUT_MS).then(fail);
    }
    return () => {
      isCurrent = false;
    };
  }, [clock, content, foundSets, tries, wanted]);

  const retry = useCallback(() => {
    setMissing(new Set());
    setTries((count) => count + 1);
  }, []);
  const words = setIds.flatMap((id) => foundSets.get(id) ?? []);
  return {
    cards: new Map(words.map((card) => [card.id, card])),
    late: came.wanted === wanted ? came.sets : new Set(),
    failed: new Set(setIds.filter((id) => missing.has(id) && !foundSets.has(id))),
    retry,
  };
}

interface Arrivals {
  /** The sets that were wanted when these came. */
  readonly wanted: string;
  readonly sets: ReadonlySet<string>;
}
