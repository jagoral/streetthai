import { phraseGate, type ContentCatalog, type WordSetSummary } from "@streetthai/content";
import { useCallback, useEffect, useState } from "react";
import type { AccessStore } from "../../billing/access-store.ts";
import type { Clock } from "../../billing/clock.ts";
import { CARDS_TIMEOUT_MS } from "../phrases/phrase-cards.ts";
import type { RowCard } from "../phrases/phrase-row.tsx";
import { packCard, type PackedCard } from "../topics/packed-cards.ts";
import { PACK_WAIT_MS } from "../topics/topic-cards.ts";

export interface SetWordsSource {
  readonly content: ContentCatalog;
  readonly access: Pick<AccessStore, "read">;
  readonly clock: Pick<Clock, "sleep">;
}

/**
 * The words that the page of a set starts with. A prerendered page has all words of a free set, and none of
 * a set that needs the Thailand Pass. In the browser a set that is open to the Learner has them when the
 * pack comes at once; otherwise the page opens without them.
 */
export async function loadFirstWords(
  { content, access, clock }: SetWordsSource,
  set: WordSetSummary,
): Promise<readonly PackedCard[]> {
  if (phraseGate(set, access.read()) !== "open") return [];
  if (typeof window === "undefined") return packedWords(await content.loadWordSet(set.id));
  return Promise.race([
    content.loadWordSet(set.id).then(packedWords, noWords),
    clock.sleep(PACK_WAIT_MS).then(noWords),
  ]);
}

export interface SetWords {
  /** The words with their lines. There is none while they load, and when they did not load. */
  readonly cards: readonly RowCard[];
  readonly state: "ready" | "loading" | "failed";
  /** Whether the words came after the page, so that they fade in. */
  readonly isLate: boolean;
  /** Asks for the words again. */
  readonly retry: () => void;
}

export interface SetWordsOptions {
  readonly content: ContentCatalog;
  readonly clock: Pick<Clock, "sleep">;
  readonly setId: string;
  /** The words that came with the page. */
  readonly first: readonly RowCard[];
  /** Whether the Learner may have the words. Nothing loads before that. */
  readonly isOpen: boolean;
}

/** The words of an open set. Without an answer for five seconds they have not loaded, but may still come. */
export function useSetWords({ content, clock, setId, first, isOpen }: SetWordsOptions): SetWords {
  const [loaded, setLoaded] = useState<readonly RowCard[]>([]);
  const [hasFailed, setHasFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const loads = isOpen && first.length === 0;

  useEffect(() => {
    if (!loads) return;
    let isCurrent = true;
    const fail = () => {
      if (isCurrent) setHasFailed(true);
    };
    void content.loadWordSet(setId).then((words = []) => {
      if (isCurrent) setLoaded(words);
    }, fail);
    void clock.sleep(CARDS_TIMEOUT_MS).then(fail);
    return () => {
      isCurrent = false;
    };
  }, [clock, content, loads, setId, tries]);

  const retry = useCallback(() => {
    setHasFailed(false);
    setTries((count) => count + 1);
  }, []);
  const cards = first.length > 0 ? first : loaded;
  return {
    cards,
    state: cards.length > 0 ? "ready" : hasFailed ? "failed" : "loading",
    isLate: first.length === 0,
    retry,
  };
}

function noWords(): readonly PackedCard[] {
  return [];
}

function packedWords(words: readonly RowCard[] = []): readonly PackedCard[] {
  return words.map(packCard);
}
