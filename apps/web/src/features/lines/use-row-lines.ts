import type { TalkLines } from "@streetthai/content";
import { useRouteContext } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useLearnerVoice } from "../learner/use-learner-voice.ts";
import { usePhraseCards } from "../phrases/use-phrase-cards.ts";
import { looseLine, type RowLine, type StoredLine } from "./row-line.ts";

export interface RowLines {
  /** The line, as much of it as is known. Nothing for one that has not loaded and has no English here. */
  readonly lineOf: (id: string) => RowLine | undefined;
  /** Whether one of the lines may still come. */
  readonly isWaiting: boolean;
}

/**
 * The lines of a list by their ids: phrases, and everything else that a talk can ask for. What the page brought with it
 * is there at once. Ask only for lines that the Learner may open.
 */
export function useRowLines(
  ids: readonly string[],
  brought: readonly StoredLine[] = nothing,
): RowLines {
  const { clock, content, db } = useRouteContext({ from: "__root__" });
  const voice = useLearnerVoice(db);
  const phrases = useMemo(
    () => new Map(content.phrases.map((phrase) => [phrase.id, phrase])),
    [content],
  );
  const cards = usePhraseCards(
    content,
    ids.filter((id) => phrases.has(id)),
    clock,
  );
  const loose = useLooseLines(ids.filter((id) => !phrases.has(id)));
  return {
    isWaiting: cards.isWaiting || loose === "waiting",
    lineOf(id) {
      const phrase = phrases.get(id);
      if (phrase === undefined) {
        return typeof loose === "object" ? looseLine(loose, id, voice) : undefined;
      }
      const card = cards.cardOf(id) ?? brought.find((one) => one.id === id);
      return { id, meaning: phrase.meaning, heard: card?.lines[voice] };
    },
  };
}

function useLooseLines(ids: readonly string[]): TalkLines | "waiting" | "failed" | "none" {
  const { content } = useRouteContext({ from: "__root__" });
  const wanted = ids.join(" ");
  const [loaded, setLoaded] = useState<Loaded>({ of: "", lines: "none" });
  useEffect(() => {
    if (wanted === "") return;
    let isCurrent = true;
    const settle = (lines: Loaded["lines"]) => {
      if (isCurrent) setLoaded({ of: wanted, lines });
    };
    content.loadTalkLines(wanted.split(" ")).then(settle, () => settle("failed"));
    return () => {
      isCurrent = false;
    };
  }, [content, wanted]);
  if (wanted === "") return "none";
  return loaded.of === wanted ? loaded.lines : "waiting";
}

interface Loaded {
  readonly of: string;
  readonly lines: TalkLines | "failed" | "none";
}

const nothing: readonly StoredLine[] = [];
