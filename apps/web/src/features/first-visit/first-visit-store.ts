import type { SettingStorage } from "../../lib/device-switch.ts";
import { firstVisitKey } from "./first-visit-key.ts";
import { parseFirstVisit } from "./first-visit.parse.ts";
import type { FirstVisit } from "./visit-run.ts";

/** Keeps where somebody is in their first visit. It belongs to the person and never leaves the phone (ADR-0008). */
export interface FirstVisitStore {
  /** The same object while nothing changes. */
  read(this: void): FirstVisit | undefined;
  /** `undefined` takes it away. When the browser refuses to write, the visit lasts until the app closes. */
  save(this: void, visit: FirstVisit | undefined): void;
  subscribe(this: void, listener: () => void): () => void;
}

export interface FirstVisitStoreOptions {
  readonly openStorage: () => SettingStorage & Partial<Pick<Storage, "removeItem">>;
  /** Tells of each key that another tab changes. */
  readonly hearOtherTabs?: ((hear: (key: string | null) => void) => void) | undefined;
}

export function createFirstVisitStore({
  openStorage,
  hearOtherTabs,
}: FirstVisitStoreOptions): FirstVisitStore {
  const listeners = new Set<() => void>();
  let text: string | null = null;
  let visit: FirstVisit | undefined;
  let isRefused = false;

  const tell = () => {
    for (const listener of listeners) listener();
  };
  hearOtherTabs?.((key) => {
    if (key === null || key.endsWith(firstVisitKey)) tell();
  });

  return {
    read() {
      if (isRefused) return visit;
      try {
        const now = openStorage().getItem(firstVisitKey);
        if (now !== text) visit = parseFirstVisit(now);
        text = now;
      } catch {
        return visit;
      }
      return visit;
    },
    save(next) {
      visit = next;
      try {
        text = next === undefined ? null : JSON.stringify(next);
        if (text === null) openStorage().removeItem?.(firstVisitKey);
        else openStorage().setItem(firstVisitKey, text);
        isRefused = false;
      } catch {
        isRefused = true;
      }
      tell();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
