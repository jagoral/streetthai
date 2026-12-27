import { useNavigate, useRouteContext, useRouter } from "@tanstack/react-router";
import { useCallback, useRef } from "react";
import { useOpenStep, type OpenStep } from "../steps/use-open-step.ts";
import { soundScreens } from "./sound-screens.ts";

declare module "@tanstack/react-router" {
  interface HistoryState {
    /** Whether a link opened the sound intro after its first screens. It goes with the first step to another. */
    readonly skipsScreens?: boolean;
    /** Whether the first screen shows the way straight to the vowel letters, as from a Word Set. */
    readonly offersLetters?: boolean;
  }
}

export interface SoundsPage {
  /** Changes when the intro has to start again at `opensAt`. */
  readonly key: string;
  /** The screen that the address asks for, and `undefined` in the page from the server. */
  readonly opensAt: OpenStep | undefined;
  /** Keeps the open screen in the address, without a new entry in the history. */
  readonly keepScreen: (screen: number) => void;
  /**
   * Goes back to where the intro was opened, or to Home when its address was opened directly. It works once,
   * because the intro stays on the screen until a slow page has loaded.
   */
  readonly close: () => void;
  /**
   * Closes it after its last screen, so that Home no longer offers it. Home still does when a link opened the
   * last screen and the Learner saw no other.
   */
  readonly finish: () => void;
}

/** What the phone and the desktop page of the Sound Spelling intro share: the address, and the way out. */
export function useSoundsPage(): SoundsPage {
  const { soundsMark } = useRouteContext({ from: "__root__" });
  const { history } = useRouter();
  const navigate = useNavigate();
  const { opensAt, key, keep } = useOpenStep({ path: "/sounds", steps: soundScreens.length });

  const keepScreen = useCallback(
    (screen: number) => {
      const hash = screen === 0 ? "" : `${screen + 1}`;
      if (!keep(hash)) return;
      void navigate({
        to: "/sounds",
        hash,
        replace: true,
        resetScroll: false,
        hashScrollIntoView: false,
      });
    },
    [keep, navigate],
  );

  const isClosing = useRef(false);

  function close(): void {
    if (isClosing.current) return;
    isClosing.current = true;
    if (history.canGoBack()) history.back();
    else void navigate({ to: "/", replace: true });
  }

  return {
    key,
    opensAt,
    keepScreen,
    close,
    finish() {
      if (history.location.state.skipsScreens !== true) soundsMark.set();
      close();
    },
  };
}
