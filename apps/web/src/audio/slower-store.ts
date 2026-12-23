import { useSyncExternalStore } from "react";

/**
 * Whether Slower is on, shared by every Phrase Card until the app reloads. Injected from the
 * composition root (`router.tsx`) through the router context key `slower`, and never saved.
 */
export interface SlowerStore {
  isOn(): boolean;
  set(on: boolean): void;
  /** Calls `listener` after each change, until the returned function is called. */
  subscribe(listener: () => void): () => void;
}

/** A store with Slower off. */
export function createSlowerStore(): SlowerStore {
  const listeners = new Set<() => void>();
  let on = false;
  return {
    isOn: () => on,
    set(next) {
      on = next;
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** Follows the store. The server and the first render in the browser show Slower off. */
export function useSlower({ isOn, subscribe }: SlowerStore): boolean {
  return useSyncExternalStore(subscribe, isOn, () => false);
}
