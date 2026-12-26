import type { SettingStorage } from "../../audio/click-sounds-setting.ts";
import type { KeepsData } from "./ask-to-keep.ts";

/** Remembers on this device what happens only once around Save. */
export interface FirstSave {
  /** Whether the Learner has been told where saves live. */
  isTold(): boolean;
  /** Answers `true` once per device, and remembers that it did. */
  take(): boolean;
  /** Asks the browser to keep the saves. The code loads with the first Save, not with the app. */
  askToKeep(): Promise<void>;
}

/**
 * Keeps the answer in the storage that `openStorage` returns. When the browser blocks storage, it lasts
 * until the app reloads.
 */
export function createFirstSave(
  openStorage: () => SettingStorage,
  openBrowser?: () => KeepsData | undefined,
): FirstSave {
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
    async askToKeep() {
      try {
        await (await import("./ask-to-keep.ts")).askToKeep(openStorage(), openBrowser);
      } catch {
        return;
      }
    },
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
