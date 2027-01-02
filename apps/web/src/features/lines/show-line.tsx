import { useLocation, useNavigate, useRouter } from "@tanstack/react-router";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useLate } from "../../lib/use-late.ts";
import type { Shown } from "./line-held-out.tsx";
import type { HeardLine, RowLine } from "./row-line.ts";

export interface ShownLine extends RowLine {
  readonly heard: HeardLine;
}

/** Fills the screen with a line, which grows from the button that was pressed. */
export type Show = (line: ShownLine, button: HTMLElement) => void;

export interface ShowProviderProps {
  children: ReactNode;
}

/**
 * Holds the screen that a Learner holds out to somebody. It is a step in the history of the browser, so that Back
 * closes it too, and the page under it stays where it was.
 */
export function ShowProvider({ children }: ShowProviderProps) {
  const router = useRouter();
  const navigate = useNavigate();
  const isShowing = useLocation({ select: ({ state }) => state.isShowing === true });
  const [shown, setShown] = useState<Shown>();
  const LineHeldOut = useLate(loadWindow, isShowing);
  const show = useCallback<Show>(
    (line, button) => {
      const { top, height } = button.getBoundingClientRect();
      setShown({ line, button, buttonMiddle: top + height / 2 });
      void navigate({
        to: ".",
        search: true,
        state: (last) => ({ ...last, isShowing: true }),
        resetScroll: false,
        viewTransition: false,
      });
    },
    [navigate],
  );
  return (
    <ShowContext value={show}>
      {children}
      {shown !== undefined && LineHeldOut !== undefined && (
        <LineHeldOut
          shown={shown}
          isOpen={isShowing}
          onClose={() => {
            if (isShowing) router.history.back();
          }}
        />
      )}
    </ShowContext>
  );
}

export function useShow(): Show {
  const show = useContext(ShowContext);
  if (show === undefined) throw new MissingShowProviderError();
  useEffect(() => void loadWindow().catch(() => undefined), []);
  return show;
}

/** Its code comes as soon as a page has something to show, so that the first press finds it. */
const loadWindow = async () => (await import("./line-held-out.tsx")).LineHeldOut;

const ShowContext = createContext<Show | undefined>(undefined);

class MissingShowProviderError extends Error {
  constructor() {
    super("Show needs a ShowProvider above it.");
    this.name = "MissingShowProviderError";
  }
}

declare module "@tanstack/react-router" {
  interface HistoryState {
    /** Whether a line fills the screen on top of the page. */
    isShowing?: boolean | undefined;
  }
}
