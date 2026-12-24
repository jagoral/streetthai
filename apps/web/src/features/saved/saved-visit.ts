import type { SavedPhrase } from "@streetthai/db";

/** What the app remembers about Save while one phrase is open. */
export interface Visit {
  readonly phraseId: string | undefined;
  /** What was stored for the phrase before the Learner removed it here. */
  readonly removed: readonly SavedPhrase[];
  /** The last tap on Save here, which only the outcome of that tap may speak for. */
  readonly tap: symbol | undefined;
  readonly message: string | undefined;
}

/**
 * The visit of the open phrase, shared by every page that shows one, so that it goes on when the same
 * phrase moves to another address.
 */
export interface SavedVisit {
  read(): Visit;
  set(visit: Visit): void;
  subscribe(listener: () => void): () => void;
  /**
   * Call it when a page with an open phrase mounts, and the returned function when it goes. The visit
   * ends once no such page is left.
   */
  enter(): () => void;
}

/** The visit of a phrase that has just opened. */
export function newVisit(phraseId: string | undefined): Visit {
  return { phraseId, removed: [], tap: undefined, message: undefined };
}

export function createSavedVisit(): SavedVisit {
  const listeners = new Set<() => void>();
  let visit = newVisit(undefined);
  let pages = 0;

  function set(next: Visit) {
    visit = next;
    for (const listener of listeners) listener();
  }

  return {
    read: () => visit,
    set,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    enter() {
      pages += 1;
      return () => {
        pages -= 1;
        queueMicrotask(() => {
          if (pages === 0) set(newVisit(undefined));
        });
      };
    },
  };
}
