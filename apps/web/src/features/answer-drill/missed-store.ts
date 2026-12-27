import type { SettingStorage } from "../../audio/click-sounds-setting.ts";
import { parseMissed } from "./missed-store.parse.ts";

/** Each missed answer as the id of its phrase and its meaning, the oldest first. A phrase may have two. */
export type Missed = readonly (readonly [phraseId: string, meaning: string])[];

/**
 * Keeps on this device which answers the Learner missed in Listen to answers, so that they come back in a
 * later run, also on another day. Injected from the composition root (`router.tsx`) through the router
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

  /** What the storage holds now, because progress from another device may have come into it. */
  const read = () => (missed = (isFull ? undefined : readKept()) ?? missed ?? []);

  return {
    read,
    record(phraseId, meaning, isUnderstood) {
      const kept = read();
      const others = kept.filter(([id, one]) => id !== phraseId || one !== meaning);
      if (isUnderstood && others.length === kept.length) return;
      const next: Missed = isUnderstood ? others : [...others, [phraseId, meaning]];
      missed = next;
      try {
        openStorage().setItem(missedKey, JSON.stringify(next));
      } catch {
        isFull = true;
      }
    },
  };
}
