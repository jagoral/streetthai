import { useNavigate, useRouter } from "@tanstack/react-router";
import { useLayoutEffect, useState } from "react";

declare module "@tanstack/react-router" {
  interface HistoryState {
    /** The name of the screen that lies over the page at this step of the history. */
    shownOver?: string;
  }
}

export interface ShownInHistory {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

/**
 * Gives a screen that lies over a page its own step in the history of the browser, at the same address. The
 * browser's Back then closes it and leaves the page. Closing it in another way takes that step back. A
 * reload keeps it open. Each screen on a page needs its own `name`.
 */
export function useShownInHistory(name: string): ShownInHistory {
  const { history } = useRouter();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    const follow = () => setOpen(history.location.state.shownOver === name);
    follow();
    return history.subscribe(follow);
  }, [history, name]);
  return {
    open,
    onOpenChange: (next) => {
      setOpen(next);
      const isStep = history.location.state.shownOver === name;
      if (next === isStep) return;
      if (next) {
        void navigate({ to: ".", search: true, state: { shownOver: name }, resetScroll: false });
      } else history.back();
    },
  };
}
