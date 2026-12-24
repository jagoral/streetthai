import type { SettingStorage } from "../../audio/click-sounds-setting.ts";

/** Remembers on this device that the Learner has been told where saves live. */
export interface FirstSave {
  isTold(): boolean;
  /** Answers `true` once per device, and remembers that it did. */
  take(): boolean;
}

/**
 * Keeps the answer in the storage that `openStorage` returns. When the browser blocks storage, it lasts
 * until the app reloads.
 */
export function createFirstSave(openStorage: () => SettingStorage): FirstSave {
  let told = false;

  function isTold(): boolean {
    try {
      told ||= openStorage().getItem(storageKey) !== null;
    } catch {
      return told;
    }
    return told;
  }

  return {
    isTold,
    take() {
      if (isTold()) return false;
      told = true;
      try {
        openStorage().setItem(storageKey, "told");
      } catch {
        return true;
      }
      return true;
    },
  };
}

const storageKey = "streetthai.first-save.v1";
