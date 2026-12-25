import { useSyncExternalStore } from "react";

/** A choice between on and off that belongs to the device, not to the account. */
export interface DeviceSwitch {
  /** What it is until the Learner changes it. The server and the first render show it. */
  readonly isOnAtFirst: boolean;
  isOn(): boolean;
  set(on: boolean): void;
  /** Calls `listener` after each change, until the returned function is called. */
  subscribe(listener: () => void): () => void;
}

/** The two functions of `localStorage` that a setting needs. */
export type SettingStorage = Pick<Storage, "getItem" | "setItem">;

export interface DeviceSwitchOptions {
  readonly key: string;
  readonly isOnAtFirst: boolean;
}

/**
 * Keeps the choice under `key` in the storage that `openStorage` returns, read when it is first asked for.
 * When the browser blocks storage, a change lasts until the app reloads.
 */
export function createDeviceSwitch(
  openStorage: () => SettingStorage,
  { key, isOnAtFirst }: DeviceSwitchOptions,
): DeviceSwitch {
  const listeners = new Set<() => void>();
  let on: boolean | undefined;

  function readSaved(): boolean {
    try {
      const saved = openStorage().getItem(key);
      return saved === "on" || (saved !== "off" && isOnAtFirst);
    } catch {
      return isOnAtFirst;
    }
  }

  return {
    isOnAtFirst,
    isOn: () => (on ??= readSaved()),
    set(next) {
      on = next;
      try {
        openStorage().setItem(key, next ? "on" : "off");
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

export function useDeviceSwitch({ isOn, subscribe, isOnAtFirst }: DeviceSwitch): boolean {
  return useSyncExternalStore(subscribe, isOn, () => isOnAtFirst);
}
