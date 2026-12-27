import { useSyncExternalStore } from "react";
import type { SettingStorage } from "../../audio/click-sounds-setting.ts";

/**
 * Whether the Learner finished the Sound Spelling intro, or hid its row on Home, on this device. Injected
 * from the composition root (`router.tsx`) through the router context key `soundsMark`.
 */
export interface SoundsMark {
  isSet(): boolean;
  set(): void;
  /**
   * Whether it was set since the app opened, and Home has not yet said to the end where the intro is now. In
   * memory only.
   */
  isNew(): boolean;
  /** Call it when the Learner leaves Home, which has said it. */
  told(): void;
  /** Reads the mark again, because progress from another device may have set it. */
  refresh(): void;
  /** Calls `listener` after a change, until the returned function is called. */
  subscribe(listener: () => void): () => void;
}

/** Where the mark is kept. The page reads it before the app runs, so the row never shows and goes away. */
export const soundsMarkKey = "streetthai.sounds.v1";

/** Keeps the mark in the storage that `openStorage` returns, or until the app is closed when it is blocked. */
export function createSoundsMark(openStorage: () => SettingStorage): SoundsMark {
  const listeners = new Set<() => void>();
  let isSet: boolean | undefined;
  let isNew = false;

  function readKept(): boolean {
    try {
      return openStorage().getItem(soundsMarkKey) !== null;
    } catch {
      return false;
    }
  }

  function keep(): void {
    try {
      openStorage().setItem(soundsMarkKey, "done");
    } catch {
      isSet = true;
    }
  }

  const read = () => (isSet ??= readKept());

  return {
    isSet: read,
    isNew: () => isNew,
    told() {
      isNew = false;
    },
    set() {
      isNew ||= !read();
      isSet = true;
      keep();
      for (const listener of listeners) listener();
    },
    refresh() {
      if (read() || !readKept()) return;
      isSet = true;
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** Follows the mark. The server and the first render in the browser do not know it. */
export function useSoundsMark({ isSet, subscribe }: SoundsMark): boolean {
  return useSyncExternalStore(subscribe, isSet, () => false);
}
