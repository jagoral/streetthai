import { useEffect, useRef } from "react";
import { eachFrame, type TalkClock } from "../daily-talk/talk-clock.ts";

/** Calls `act` once, `ms` after this is no longer `undefined`, by the clock of the talk. */
export function useAfter(clock: TalkClock, ms: number | undefined, act: () => void): void {
  const latest = useRef(act);
  useEffect(() => {
    latest.current = act;
  });
  useEffect(() => {
    if (ms === undefined) return;
    const since = clock.now();
    const cancel = eachFrame(clock, () => {
      if (clock.now() - since < ms) return;
      cancel();
      latest.current();
    });
    return cancel;
  }, [clock, ms]);
}
