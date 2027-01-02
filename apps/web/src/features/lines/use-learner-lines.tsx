import { useRouteContext } from "@tanstack/react-router";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createLearnNext, type LearnNextStore, type LinesNext } from "./learn-next.ts";
import {
  createLearnerLines,
  type LearnerLines,
  type LearnerLinesStore,
  type LineStanding,
} from "./learner-lines.ts";

export interface LearnerLinesProviderProps {
  children: ReactNode;
}

/**
 * Holds the lines of the Learner for the three places, and those that wait to be learned. It looks again when the Learner
 * comes back to the page.
 */
export function LearnerLinesProvider({ children }: LearnerLinesProviderProps) {
  const { content, metDays, openStorage, places } = useRouteContext({ from: "__root__" });
  const [store] = useState(() => createLearnerLines({ openStorage, metDays, places, content }));
  const [next] = useState(() => createLearnNext(openStorage));
  useEffect(() => {
    const listening = new AbortController();
    const { signal } = listening;
    for (const moment of ["storage", "pageshow", "focus"]) {
      window.addEventListener(moment, store.refresh, { signal });
      window.addEventListener(moment, next.refresh, { signal });
    }
    signal.addEventListener("abort", places.subscribe(store.refresh));
    return () => listening.abort();
  }, [next, places, store]);
  return (
    <LearnerLinesContext value={store}>
      <LearnNextContext value={next}>{children}</LearnNextContext>
    </LearnerLinesContext>
  );
}

/** The lines of the Learner, or `undefined` until the browser has taken the page over. */
export function useLearnerLines(): LearnerLines | undefined {
  const { subscribe, read } = useLearnerLinesStore();
  return useSyncExternalStore<LearnerLines | undefined>(subscribe, read, nobodys);
}

export function useLearnerLinesStore(): LearnerLinesStore {
  const store = useContext(LearnerLinesContext);
  if (store === undefined) throw new MissingLearnerLinesError();
  return store;
}

/** What the talks know of a line, or `undefined` until the browser has taken the page over. */
export function useLineStanding(id: string): LineStanding | undefined {
  const { subscribe, standingOf } = useLearnerLinesStore();
  return useSyncExternalStore<LineStanding | undefined>(subscribe, () => standingOf(id), nobodys);
}

/** The list behind "Learn it next", and what changes it. */
export interface LearnNext extends Pick<LearnNextStore, "take" | "undo" | "takeAll" | "undoAll"> {
  /** Empty until the browser has taken the page over. */
  readonly lines: LinesNext;
}

export function useLearnNext(): LearnNext {
  const store = useContext(LearnNextContext);
  if (store === undefined) throw new MissingLearnerLinesError();
  const lines = useSyncExternalStore(store.subscribe, store.read, nothingNext);
  return { ...store, lines };
}

const LearnerLinesContext = createContext<LearnerLinesStore | undefined>(undefined);
const LearnNextContext = createContext<LearnNextStore | undefined>(undefined);
const nobodyNext: LinesNext = { ids: [], taken: [] };

function nothingNext(): LinesNext {
  return nobodyNext;
}

function nobodys(): undefined {
  return undefined;
}

class MissingLearnerLinesError extends Error {
  constructor() {
    super("The lines of the Learner need a LearnerLinesProvider above them.");
    this.name = "MissingLearnerLinesError";
  }
}
