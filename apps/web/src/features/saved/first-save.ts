import type { SettingStorage } from "../../audio/click-sounds-setting.ts";

/** Remembers on this device that the Learner has been told where saves live. */
export interface FirstSave {
  /** Answers `true` once per device, and remembers that it did. */
  take(): boolean;
}

/**
 * Keeps the answer in the storage that `openStorage` returns. When the browser blocks storage, it lasts
 * until the app reloads.
 */
export function createFirstSave(openStorage: () => SettingStorage): FirstSave {
  let isTold = false;
  return {
    take() {
      if (isTold) return false;
      isTold = true;
      try {
        const storage = openStorage();
        if (storage.getItem(storageKey) !== null) return false;
        storage.setItem(storageKey, "told");
      } catch {
        return true;
      }
      return true;
    },
  };
}

const storageKey = "streetthai.first-save.v1";
