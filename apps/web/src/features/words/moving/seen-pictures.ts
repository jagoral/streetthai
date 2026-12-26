import type { SettingStorage } from "../../../audio/click-sounds-setting.ts";

/** Remembers on this device the words whose picture the Learner has seen to its last step. */
export interface SeenPictures {
  readonly has: (wordId: string) => boolean;
  readonly add: (wordId: string) => void;
}

/**
 * Keeps the words in the storage that `openStorage` returns. When the browser blocks storage, they last
 * until the app reloads.
 */
export function createSeenPictures(openStorage: () => SettingStorage): SeenPictures {
  const seen = new Set<string>();

  function read(): void {
    try {
      for (const id of openStorage().getItem(storageKey)?.split(" ") ?? []) seen.add(id);
    } catch {
      return;
    }
  }

  return {
    has(wordId) {
      read();
      return seen.has(wordId);
    },
    add(wordId) {
      read();
      seen.add(wordId);
      try {
        openStorage().setItem(storageKey, [...seen].join(" "));
      } catch {
        return;
      }
    },
  };
}

const storageKey = "streetthai.seen-pictures.v1";
