import { useLocation } from "@tanstack/react-router";

/** Whether the address is the one of the replies to a sentence, which opens it with the first reply large. */
export function useAtReplies(): boolean {
  return useLocation({ select: ({ pathname }) => /\/replies\/?$/.test(pathname) });
}
