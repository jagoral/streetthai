import { lineWords, type WordLine } from "@streetthai/content";
import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useReducer } from "react";
import type { RideMotion } from "../../ride/ride-motion.ts";
import {
  afterTableEvent,
  emptyTable,
  type LineActs,
  type TableEvent,
  type TablePose,
} from "./acts.ts";

/** A picture that can act, and what the words of one line do in it. */
export interface Acting {
  readonly acts: LineActs;
  readonly tell: (event: TableEvent) => void;
}

export interface Table extends Pick<Acting, "tell"> {
  readonly pose: TablePose;
}

/** The Learner's table. Draw `pose`, and give `tell` to the line that acts on it. */
export function useTable(): Table {
  const [pose, tell] = useReducer(afterTableEvent, emptyTable);
  return { pose, tell };
}

export interface ActsAlongOptions {
  line: WordLine;
  acting: Acting | undefined;
  motion: RideMotion;
  /** The syllable that the voice says now. */
  syllable: number | undefined;
}

export interface ActsAlong {
  /** The line is said from its start. */
  readonly begin: () => void;
  /** The voice is over, however it ended. */
  readonly end: () => void;
  /** A word is said alone. */
  readonly tap: (word: number) => void;
}

/**
 * Lets each word of a line act at the moment when the voice says it. With less motion all of them have acted from the
 * start, because one still picture tells the same.
 */
export function useActsAlong({ line, acting, motion, syllable }: ActsAlongOptions): ActsAlong {
  const words = useMemo(() => lineWords(line), [line]);
  const word = syllable === undefined ? -1 : words.findLastIndex(({ from }) => from <= syllable);

  const reach = (place: number) => acting?.tell({ type: "reach", acts: acting.acts, word: place });
  const end = () => reach(words.length - 1);
  const begin = () => {
    acting?.tell({ type: "begin" });
    if (motion.reduced()) end();
  };

  const onOpen = useEffectEvent(begin);
  useLayoutEffect(() => onOpen(), []);
  const onWord = useEffectEvent(reach);
  useEffect(() => {
    if (word >= 0) onWord(word);
  }, [word]);

  return {
    begin,
    end,
    tap: (place) => acting?.tell({ type: "tap", acts: acting.acts, word: place }),
  };
}
