import { useNavigate, useRouter, type HistoryState } from "@tanstack/react-router";
import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";

declare module "@tanstack/react-router" {
  interface HistoryState {
    /** How many screens of the first visit lie before this one. */
    visitDepth?: number;
  }
}

export interface VisitBack<Screen> {
  /** Notes the screen that the Learner leaves, so that Back of the phone leads to it. Call it in the tap. */
  readonly goDeeper: (from: Screen) => void;
  /** Out of the visit, past every screen that was noted. */
  readonly leave: () => void;
  /** Back to the first screen that was noted here. Answers whether there was one. */
  readonly toFirst: () => boolean;
}

/**
 * Back of the phone inside the first visit: one screen back where `onBack` takes it, and out of the visit otherwise.
 * After a reload the screens before are forgotten, and Back leads out.
 */
export function useVisitBack<Screen>(
  onBack: (to: Screen) => boolean,
  onLeave: () => void,
): VisitBack<Screen> {
  const navigate = useNavigate();
  const { history } = useRouter();
  const [path] = useState(() => history.location.pathname);
  const at = useRef(depthOf(history.location));
  const screens = useRef(new Map<number, Screen>());
  const isLeaving = useRef(false);

  const leave = useCallback(() => {
    if (isLeaving.current) return;
    isLeaving.current = true;
    if (at.current === 0) onLeave();
    else history.go(-at.current);
  }, [history, onLeave]);

  const arrive = useEffectEvent((now: number) => {
    const isBack = now < at.current;
    at.current = now;
    if (!isBack) return;
    if (isLeaving.current) {
      onLeave();
      return;
    }
    const screen = screens.current.get(now);
    if (screen === undefined || !onBack(screen)) leave();
  });
  useEffect(
    () =>
      history.subscribe(({ location }) => {
        if (location.pathname === path) arrive(depthOf(location));
      }),
    [history, path],
  );

  return {
    leave,
    goDeeper(from) {
      screens.current.set(at.current, from);
      at.current += 1;
      void navigate({
        to: ".",
        state: { visitDepth: at.current },
        viewTransition: false,
        resetScroll: false,
      });
    },
    toFirst() {
      if (at.current === 0 || !screens.current.has(0)) return false;
      history.go(-at.current);
      return true;
    },
  };
}

function depthOf({ state }: Entry): number {
  return state.visitDepth ?? 0;
}

interface Entry {
  readonly state: HistoryState;
}
