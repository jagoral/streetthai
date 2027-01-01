import type { SettingStorage } from "../../audio/click-sounds-setting.ts";
import { parseTalkMarks } from "./talks-done.parse.ts";

/**
 * Remembers which Evenings of the story the Learner has finished and which Big Talks they have held. Both follow the
 * account. No screen asks it yet: the first one that does adds it to the composition root (`router.tsx`).
 */
export interface TalksDone {
  /** The lowest Evening, from 1 on, that no device has finished. It does not know how many there are. */
  nextEvening(): number;
  finishEvening(evening: number): void;
  /** The ids of the Big Talks that were held to their end. */
  talksHeld(): ReadonlySet<string>;
  finishTalk(talk: string): void;
}

export const talksDoneKey = "streetthai.talks-done.v1";

/** When the browser refuses to write, the marks last until the app closes. */
export function createTalksDone(openStorage: () => SettingStorage): TalksDone {
  let known: ReadonlySet<string> = new Set();

  function marks(): ReadonlySet<string> {
    try {
      known = new Set([...parseTalkMarks(openStorage().getItem(talksDoneKey)), ...known]);
    } catch {
      return known;
    }
    return known;
  }

  function set(mark: string): void {
    known = new Set([...marks(), mark]);
    try {
      openStorage().setItem(talksDoneKey, JSON.stringify([...known]));
    } catch {
      return;
    }
  }

  return {
    nextEvening() {
      const done = marks();
      let evening = 1;
      while (done.has(`evening:${evening}`)) evening += 1;
      return evening;
    },
    finishEvening: (evening) => set(`evening:${evening}`),
    talksHeld: () => new Set([...marks()].flatMap((mark) => /^talk:(.+)$/.exec(mark)?.[1] ?? [])),
    finishTalk: (talk) => set(`talk:${talk}`),
  };
}
