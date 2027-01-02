import { useLocation } from "@tanstack/react-router";

/** Whether the address is the one of the replies to a sentence, which opens it with the first reply large. */
export function useAtReplies(): boolean {
  return useLocation({ select: ({ pathname }) => isAtReplies(pathname) });
}

export function isAtReplies(path: string): boolean {
  return /\/replies\/?$/.test(path);
}
