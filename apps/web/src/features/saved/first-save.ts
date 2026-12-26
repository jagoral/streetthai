import type { SettingStorage } from "../../audio/click-sounds-setting.ts";

/** Remembers on this device what happens only once around Save. */
export interface FirstSave {
  /** Whether the Learner has been told where saves live. */
  isTold(): boolean;
  /** Answers `true` once per device, and remembers that it did. */
  take(): boolean;
  /**
   * Asks the browser once per device not to delete the saves by itself. Call it inside the tap on Save:
   * Firefox shows the Learner a question then, and the other browsers decide without one. A "no" changes
   * nothing.
   */
  askToKeep(): void;
}

/** The part of `navigator.storage` that asks. Older browsers have none. */
export type KeepsData = Partial<Pick<StorageManager, "persist">>;

/**
 * Keeps the answers in the storage that `openStorage` returns. When the browser blocks storage, they last
 * until the app reloads.
 */
export function createFirstSave(
  openStorage: () => SettingStorage,
  openBrowser: () => KeepsData | undefined = () => navigator.storage,
): FirstSave {
  const told = createOnce(openStorage, "streetthai.first-save.v1", "told");
  const asked = createOnce(openStorage, "streetthai.asked-to-keep.v1", "asked");
  return {
    isTold: told.isDone,
    take: told.take,
    askToKeep() {
      if (asked.take()) void askBrowser(openBrowser);
    },
  };
}

async function askBrowser(openBrowser: () => KeepsData | undefined): Promise<void> {
  try {
    await openBrowser()?.persist?.();
  } catch {
    return;
  }
}

interface Once {
  isDone(): boolean;
  take(): boolean;
}

function createOnce(openStorage: () => SettingStorage, key: string, mark: string): Once {
  let done = false;

  function isDone(): boolean {
    try {
      done ||= openStorage().getItem(key) !== null;
    } catch {
      return done;
    }
    return done;
  }

  return {
    isDone,
    take() {
      if (isDone()) return false;
      done = true;
      try {
        openStorage().setItem(key, mark);
      } catch {
        return true;
      }
      return true;
    },
  };
}
