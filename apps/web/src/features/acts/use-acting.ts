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
  /** For each word whether it does something. */
  readonly acts: readonly (string | undefined)[];
  /** Before the picture is there it is told everything too, and then it shows where that led. */
  readonly tell: (event: LineEvent) => void;
  /** The picture stands on the page. It loads late, so until then nobody may be told that a word acts. */
  readonly isThere: boolean;
}

export type LineEvent =
  /** The line is said from its start. */
  | { readonly type: "begin" }
  /** The voice is at this word, or the word is tapped. */
  | { readonly type: "reach" | "tap"; readonly word: number };

export interface Table {
  readonly pose: TablePose;
  readonly tell: (event: TableEvent) => void;
}

export function actingOnTable(
  acts: LineActs,
  { tell }: Pick<Table, "tell">,
  isThere: boolean,
): Acting {
  return {
    acts,
    isThere,
    tell: (event) => tell(event.type === "begin" ? event : { ...event, acts }),
  };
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

  const reach = (place: number) => acting?.tell({ type: "reach", word: place });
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
    tap: (place) => acting?.tell({ type: "tap", word: place }),
  };
}
