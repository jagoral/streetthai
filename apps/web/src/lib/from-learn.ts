import type { DayEnd } from "../features/met-days/met-days.ts";
import { useHydrated, useLocation } from "@tanstack/react-router";

declare module "@tanstack/react-router" {
  interface HistoryState {
    /** Set where Home opened a phrase, or one before it, and the Scene of the day may end with it. */
    dayEnd?: DayEnd | undefined;
    /** Whether Home opened a phrase, or one before it, so that Next leads to the next one that is not done. */
    skipsDone?: boolean | undefined;
    /** Whether Learn opened a phrase, or one before it, so that the way back leads there. */
    fromLearn?: boolean | undefined;
  }
}

/** Whether Learn opened the page that is open. The server cannot know, so the first render says no. */
export function useIsFromLearn(): boolean {
  const isFromLearn = useLocation({ select: ({ state }) => state.fromLearn === true });
  return useHydrated() && isFromLearn;
}
