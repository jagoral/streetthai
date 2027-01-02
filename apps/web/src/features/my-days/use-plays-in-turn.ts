import { useMemo, useState } from "react";
import type { LineEnd } from "../daily-talk/use-line-voice.ts";

/** Which of several lines on a page sounds now. */
export interface PlaysInTurn {
  readonly now: number | undefined;
  /** Whether the next one follows by itself. */
  readonly goesOn: boolean;
  /** The last one that stayed silent, because its sound is not on the phone. It holds until something plays again. */
  readonly silent: number | undefined;
  /** Plays one line alone, or ends it. */
  readonly toggle: (place: number) => void;
  /** Plays all of them from the first one on, or ends that. */
  readonly toggleAll: () => void;
  /**
   * Call it when the line at this place is over. One that stayed silent ends the run too: without a signal the others
   * are silent as well, and the page would rush through them.
   */
  readonly over: (place: number, end: LineEnd) => void;
  /** Ends what plays, and nothing follows it. */
  readonly stop: () => void;
}

export function usePlaysInTurn(count: number): PlaysInTurn {
  const [turn, setTurn] = useState<Turn>(nothing);
  return useMemo(
    () => ({
      now: turn.place,
      goesOn: turn.goesOn,
      silent: turn.silent,
      toggle: (place) =>
        setTurn((last) => (last.place === place ? nothing : { place, goesOn: false })),
      toggleAll: () => setTurn((last) => (last.goesOn ? nothing : { place: 0, goesOn: true })),
      over: (place, { hasFailed }) =>
        setTurn((last) => {
          if (last.place !== place) return last;
          if (hasFailed) return { goesOn: false, silent: place };
          const next = place + 1;
          return last.goesOn && next < count ? { place: next, goesOn: true } : nothing;
        }),
      stop: () => setTurn(nothing),
    }),
    [count, turn],
  );
}

interface Turn {
  readonly place?: number;
  readonly goesOn: boolean;
  readonly silent?: number;
}

const nothing: Turn = { goesOn: false };
