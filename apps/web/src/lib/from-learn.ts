import { useHydrated, useLocation } from "@tanstack/react-router";

/** Whether Learn opened the page that is open. The server cannot know, so the first render says no. */
export function useIsFromLearn(): boolean {
  const isFromLearn = useLocation({ select: ({ state }) => state.fromLearn === true });
  return useHydrated() && isFromLearn;
}
