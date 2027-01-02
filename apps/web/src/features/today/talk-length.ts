import type { Minutes } from "@streetthai/talk";
import type { SettingStorage } from "../../lib/device-switch.ts";

/** How long the Learner wants to talk. It belongs to the device, not to the account. */
export interface TalkLength {
  read(): Minutes;
  /** Call it when they choose a length, and not when the app suggests one. */
  keep(minutes: Minutes): void;
  subscribe(listener: () => void): () => void;
}

/** When the browser blocks storage, a choice lasts until the app reloads. */
export function createTalkLength(openStorage: () => SettingStorage): TalkLength {
  const listeners = new Set<() => void>();
  let chosen: Minutes | undefined;

  function stored(): Minutes {
    try {
      const text = openStorage().getItem(talkLengthKey);
      return lengths.find((one) => String(one) === text) ?? usual;
    } catch {
      return usual;
    }
  }

  return {
    read: () => (chosen ??= stored()),
    keep(minutes) {
      chosen = minutes;
      try {
        openStorage().setItem(talkLengthKey, String(minutes));
      } catch {
        chosen = minutes;
      }
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export const talkLengthKey = "streetthai.talk-length.v1";

const lengths: readonly Minutes[] = [1, 3, 6];
const usual: Minutes = 3;
