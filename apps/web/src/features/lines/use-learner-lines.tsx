import { useRouteContext } from "@tanstack/react-router";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createLearnerLines, type LearnerLines, type LearnerLinesStore } from "./learner-lines.ts";

export interface LearnerLinesProviderProps {
  children: ReactNode;
}

/** Holds the lines of the Learner for the three places. It looks again when the Learner comes back to the page. */
export function LearnerLinesProvider({ children }: LearnerLinesProviderProps) {
  const { content, metDays, openStorage, places } = useRouteContext({ from: "__root__" });
  const [store] = useState(() => createLearnerLines({ openStorage, metDays, places, content }));
  useEffect(() => {
    const listening = new AbortController();
    const { signal } = listening;
    for (const moment of ["storage", "pageshow", "focus"]) {
      window.addEventListener(moment, store.refresh, { signal });
    }
    signal.addEventListener("abort", places.subscribe(store.refresh));
    return () => listening.abort();
  }, [places, store]);
  return <LearnerLinesContext value={store}>{children}</LearnerLinesContext>;
}

/** The lines of the Learner, or `undefined` until the browser has taken the page over. */
export function useLearnerLines(): LearnerLines | undefined {
  const { subscribe, read } = useLearnerLinesStore();
  return useSyncExternalStore<LearnerLines | undefined>(subscribe, read, nobodys);
}

/** Notes that a line was played or shown here. */
export function useLearnerLinesStore(): LearnerLinesStore {
  const store = useContext(LearnerLinesContext);
  if (store === undefined) throw new MissingLearnerLinesError();
  return store;
}

const LearnerLinesContext = createContext<LearnerLinesStore | undefined>(undefined);

function nobodys(): undefined {
  return undefined;
}

class MissingLearnerLinesError extends Error {
  constructor() {
    super("The lines of the Learner need a LearnerLinesProvider above them.");
    this.name = "MissingLearnerLinesError";
  }
}
