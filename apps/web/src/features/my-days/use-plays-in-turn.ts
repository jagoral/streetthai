import { useMemo, useState } from "react";

/** Which of several lines on a page sounds now. */
export interface PlaysInTurn {
  readonly now: number | undefined;
  /** Whether the next one follows by itself. */
  readonly goesOn: boolean;
  /** Plays one line alone, or ends it. */
  readonly toggle: (place: number) => void;
  /** Plays all of them from the first one on, or ends that. */
  readonly toggleAll: () => void;
  /** Call it when the line at this place is over, however it ended. */
  readonly over: (place: number) => void;
}

export function usePlaysInTurn(count: number): PlaysInTurn {
  const [turn, setTurn] = useState<Turn>();
  return useMemo(
    () => ({
      now: turn?.place,
      goesOn: turn?.goesOn ?? false,
      toggle: (place) =>
        setTurn((last) => (last?.place === place ? undefined : { place, goesOn: false })),
      toggleAll: () =>
        setTurn((last) => (last?.goesOn === true ? undefined : { place: 0, goesOn: true })),
      over: (place) =>
        setTurn((last) => {
          if (last?.place !== place) return last;
          const next = place + 1;
          return last.goesOn && next < count ? { place: next, goesOn: true } : undefined;
        }),
    }),
    [count, turn],
  );
}

interface Turn {
  readonly place: number;
  readonly goesOn: boolean;
}
