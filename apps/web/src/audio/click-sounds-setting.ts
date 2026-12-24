import { useSyncExternalStore } from "react";

/**
 * Whether keys and choices sound, on until the Learner turns it off. It belongs to the device, not to the
 * account. Injected from the composition root (`router.tsx`) through the router context key
 * `clickSoundsSetting`.
 */
export interface ClickSoundsSetting {
  isOn(): boolean;
  set(on: boolean): void;
  /** Calls `listener` after each change, until the returned function is called. */
  subscribe(listener: () => void): () => void;
}

/** The two functions of `localStorage` that the setting needs. */
export type SettingStorage = Pick<Storage, "getItem" | "setItem">;

/**
 * Keeps the setting in the storage that `openStorage` returns, read when it is first asked for. When
 * the browser blocks storage, a change lasts until the app reloads.
 */
export function createClickSoundsSetting(openStorage: () => SettingStorage): ClickSoundsSetting {
  const listeners = new Set<() => void>();
  let on: boolean | undefined;

  function readSaved(): boolean {
    try {
      return openStorage().getItem(storageKey) !== "off";
    } catch {
      return true;
    }
  }

  return {
    isOn: () => (on ??= readSaved()),
    set(next) {
      on = next;
      try {
        openStorage().setItem(storageKey, next ? "on" : "off");
      } catch {
        on = next;
      }
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** Follows the setting. The server and the first render in the browser show it on. */
export function useClickSoundsSetting({ isOn, subscribe }: ClickSoundsSetting): boolean {
  return useSyncExternalStore(subscribe, isOn, () => true);
}

const storageKey = "streetthai.click-sounds.v1";
