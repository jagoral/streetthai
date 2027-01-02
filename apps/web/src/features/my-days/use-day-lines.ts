import { voices, type TalkLine, type TalkLines, type Voice } from "@streetthai/content";
import { useRouteContext } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useLearnerVoice } from "../learner/use-learner-voice.ts";

/** The lines of some entries of the diary. */
export interface DayLines {
  /** The voice of the Learner. */
  readonly voice: Voice;
  /** Whether the lines may still come. */
  readonly isWaiting: boolean;
  /**
   * The line in a voice, that of the Learner unless it is said, or in the other one when only that is recorded. It is
   * `undefined` for a line that is not there any more, whose English the diary still has.
   */
  readonly lineOf: (id: string | undefined, voice?: Voice) => TalkLine | undefined;
  /** What somebody can say about a picture. Nothing until the lines are here. */
  readonly answers: Pick<TalkLines, "dayAnswers" | "dishAnswers"> | undefined;
}

export function useDayLines(ids: readonly string[]): DayLines {
  const { content, db } = useRouteContext({ from: "__root__" });
  const voice = useLearnerVoice(db);
  const wanted = [...new Set(ids)].toSorted().join(" ");
  const [loaded, setLoaded] = useState<Loaded>();
  useEffect(() => {
    if (wanted === "") return;
    let isCurrent = true;
    const settle = (lines: TalkLines | undefined) => {
      if (isCurrent) setLoaded({ of: wanted, ids: new Set(wanted.split(" ")), lines });
    };
    content.loadTalkLines(wanted.split(" ")).then(settle, () => settle(undefined));
    return () => {
      isCurrent = false;
    };
  }, [content, wanted]);
  return useMemo(() => {
    const { lines, ids: known = new Set<string>(), of } = loaded ?? {};
    return {
      voice,
      isWaiting: wanted !== "" && of !== wanted,
      answers: lines,
      lineOf(id, by = voice) {
        if (id === undefined || lines === undefined || !known.has(id)) return undefined;
        return [by, ...voices].flatMap((one) => lines.find(id, one) ?? [])[0];
      },
    };
  }, [loaded, voice, wanted]);
}

interface Loaded {
  readonly of: string;
  readonly ids: ReadonlySet<string>;
  readonly lines: TalkLines | undefined;
}
