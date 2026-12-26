import { useHydrated } from "@tanstack/react-router";
import {
  cloneElement,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from "react";

/** The code of a window, such as a sheet, that is not in the files a page needs to start. */
export interface LaterCode<Window> {
  readonly load: () => Promise<Window>;
  /** The window, once it has loaded for any page. */
  readonly loaded: () => Window | undefined;
}

export function laterCode<Window>(load: () => Promise<Window>): LaterCode<Window> {
  let window: Window | undefined;
  return {
    load: async () => (window ??= await load()),
    loaded: () => window,
  };
}

/** What a window that loads later gets: the button that opens it, and whether it is open. */
export interface LaterWindow {
  readonly trigger: ReactElement;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

export interface WindowLaterProps<Window> {
  code: LaterCode<Window>;
  /** The button. It stands in the page from the start, and the window takes it over. */
  trigger: ReactElement<ComponentProps<"button">>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: (Window: Window, window: LaterWindow) => ReactNode;
}

/**
 * A button whose window loads as soon as the page can be used. A tap before that opens the window when it is
 * there. The window takes the button over while nobody touches it, or else with the tap, so that no tap and no
 * focus is lost. When a tap finds that the window cannot load, the page shows its error with Try again.
 */
export function WindowLater<Window>({
  code,
  trigger,
  open,
  onOpenChange,
  children,
}: WindowLaterProps<Window>) {
  const hydrated = useHydrated();
  const place = useRef<HTMLSpanElement>(null);
  const [loaded, setLoaded] = useState(() => box(code.loaded()));
  const [isAsked, setIsAsked] = useState(false);
  const [, fail] = useState<never>();

  useEffect(() => {
    if (!hydrated || loaded !== undefined) return;
    let isGone = false;
    const button = place.current?.firstElementChild;
    if (button === null || button === undefined || button.getClientRects().length === 0) return;
    void code.load().then(
      (window) => {
        if (!isGone && !button.matches(":active, :focus")) setLoaded(box(window));
      },
      () => undefined,
    );
    return () => {
      isGone = true;
    };
  }, [code, hydrated, loaded]);

  useLayoutEffect(() => {
    if (!isAsked || loaded === undefined) return;
    place.current?.querySelector("button")?.focus({ preventScroll: true });
    setIsAsked(false);
    onOpenChange(true);
  }, [isAsked, loaded, onOpenChange]);

  async function ask(): Promise<void> {
    setIsAsked(true);
    try {
      setLoaded(box(await code.load()));
    } catch (reason) {
      fail(() => {
        throw reason;
      });
    }
  }

  return (
    <span ref={place} className="contents">
      {loaded === undefined
        ? cloneElement(trigger, {
            type: "button",
            "aria-haspopup": "dialog",
            "aria-expanded": false,
            "aria-busy": isAsked || undefined,
            onClick: () => void ask(),
          })
        : children(loaded.window, { trigger, open, onOpenChange })}
    </span>
  );
}

/** A component is a function, which `useState` would call. */
function box<Window>(window: Window | undefined): Loaded<Window> | undefined {
  return window === undefined ? undefined : { window };
}

interface Loaded<Window> {
  readonly window: Window;
}
