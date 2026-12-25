import type { SettingStorage } from "../../audio/click-sounds-setting.ts";
import { parseMissed } from "./missed-store.parse.ts";

/** The meaning of each missed answer, by the id of its phrase, the oldest first. */
export type Missed = ReadonlyMap<string, string>;

/**
 * Keeps on this device which answers the Learner missed in Listen to answers, so that they come back in the
 * next run, also on another day. Injected from the composition root (`router.tsx`) through the router
 * context key `missedAnswers`.
 */
export interface MissedStore {
  read(): Missed;
  /** Remembers the first pick for an answer in a run. An answer that was understood leaves the list. */
  record(phraseId: string, meaning: string, isUnderstood: boolean): void;
}

export const missedKey = "streetthai.missed-answers.v1";

/** When the browser blocks the storage, the answers last until the app reloads. */
export function createMissedStore(openStorage: () => SettingStorage): MissedStore {
  let missed: Missed | undefined;
  let isFull = false;

  function readKept(): Missed | undefined {
    try {
      return parseMissed(openStorage().getItem(missedKey));
    } catch {
      return undefined;
    }
  }

  const read = () => (missed ??= readKept() ?? new Map());

  return {
    read,
    record(phraseId, meaning, isUnderstood) {
      const kept = (isFull ? undefined : readKept()) ?? read();
      if (isUnderstood && !kept.has(phraseId)) return;
      const next = new Map(kept);
      next.delete(phraseId);
      if (!isUnderstood) next.set(phraseId, meaning);
      missed = next;
      try {
        openStorage().setItem(missedKey, JSON.stringify([...next]));
      } catch {
        isFull = true;
      }
    },
  };
}
