import { phraseGate, type WordSetSummary } from "@streetthai/content";
import { getRouteApi } from "@tanstack/react-router";
import { useAccess } from "../../billing/access-store.ts";
import { useListAccess, useTopicAccess } from "../../billing/last-access.ts";
import { useLearnerVoice } from "../learner/use-learner-voice.ts";
import { useReturnToRow } from "../phrases/also-say.tsx";
import type { RowCard } from "../phrases/phrase-row.tsx";
import { pricesSet } from "../price-drill/prices-words.ts";
import { useSetOrigin } from "../saved/use-list-name.ts";
import { phraseBehind } from "./phrase-words.ts";
import { useFoundWordsSource } from "./use-found-words-source.ts";
import { useSetWords } from "./use-set-words.ts";
import { WordsDesktop } from "./words-desktop.tsx";

export interface WordSetOnDesktopProps {
  set: WordSetSummary;
  /** The words that came with the page. */
  first: readonly RowCard[];
}

/** The open Word Set of a page beside all others. Key it by the set. */
export function WordSetOnDesktop({ set, first }: WordSetOnDesktopProps) {
  const {
    access: store,
    audio,
    clock,
    content,
    db,
    englishFirst,
    focusReturn,
    lastAccess,
    stage,
  } = root.useRouteContext();
  const access = useAccess(store);
  const from = useSetOrigin();
  const phrase = phraseBehind(content, set.id, from);
  useReturnToRow(phrase, stage);
  return (
    <WordsDesktop
      sets={content.wordSets}
      source={useFoundWordsSource()}
      set={set}
      from={from}
      phrase={phrase}
      hasPrices={set.id === pricesSet && content.priceCount > 0}
      topic={content.topics.find(({ id }) => id === set.topicId)}
      words={useSetWords({
        content,
        clock,
        setId: set.id,
        first,
        isOpen: phraseGate(set, access) === "open",
      })}
      access={useTopicAccess(access, lastAccess)}
      listAccess={useListAccess(access, lastAccess)}
      memory={stage}
      audio={audio}
      clock={clock}
      englishFirst={englishFirst}
      voice={useLearnerVoice(db)}
      focusReturn={focusReturn}
    />
  );
}

const root = getRouteApi("__root__");
