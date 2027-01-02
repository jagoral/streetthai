import type { KeptClips } from "../../audio/kept-clips.ts";
import type { AreaStorage } from "../../lib/area.ts";
import type { SettingStorage } from "../../lib/device-switch.ts";
import { createLineMemory, type LineMemory } from "../daily-talk/line-memory.ts";
import { createTalkSwitches, type TalkSwitches } from "../daily-talk/talk-switches.ts";
import { createTalksDone, type TalksDone } from "../daily-talk/talks-done.ts";
import type { Clock } from "../../billing/clock.ts";
import { createDiary, type Diary } from "../days/diary.ts";
import type { MetDaysStore } from "../old-lines/met-days.ts";
import { createTalkLength, type TalkLength } from "../today/talk-length.ts";
import { createTalkStore, type TalkStore } from "./talk-store.ts";

/** Everything that the Daily Talk keeps and asks of the phone. The composition root makes one. */
export interface DailyTalk {
  readonly store: TalkStore;
  readonly lineMemory: LineMemory;
  readonly talksDone: TalksDone;
  readonly diary: Diary;
  readonly switches: TalkSwitches;
  readonly length: TalkLength;
  readonly clips: Pick<KeptClips, "addresses" | "need">;
  readonly signal: Signal;
}

/** Whether a recording can come from the network now. */
export interface Signal {
  isThere(): boolean;
  /** Calls `listener` when it comes and when it goes, until the returned function is called. */
  subscribe(listener: () => void): () => void;
}

export interface DailyTalkOptions {
  /** What belongs to the person who uses this browser now. */
  readonly openStorage: () => AreaStorage;
  /** The settings of the device. */
  readonly openDeviceStorage: () => SettingStorage;
  readonly clock: Pick<Clock, "now">;
  readonly metDays: Pick<MetDaysStore, "read" | "daysAway">;
  readonly clips: Pick<KeptClips, "addresses" | "need">;
  readonly signal?: Signal;
  readonly hearOtherTabs?: (hear: (key: string | null) => void) => void;
}

/** A line that is said at 23:50 comes back on the next day of the Learner, so the line memory counts by the diary. */
export function createDailyTalk(options: DailyTalkOptions): DailyTalk {
  const { openStorage, openDeviceStorage, clock, metDays, clips, hearOtherTabs } = options;
  const diary = createDiary(openStorage, clock);
  return {
    store: createTalkStore({ openStorage, ...(hearOtherTabs && { hearOtherTabs }) }),
    lineMemory: createLineMemory(openStorage, {
      read: metDays.read,
      daysAway: metDays.daysAway,
      today: diary.today,
    }),
    talksDone: createTalksDone(openStorage),
    diary,
    switches: createTalkSwitches(openDeviceStorage),
    length: createTalkLength(openDeviceStorage),
    clips,
    signal: options.signal ?? browserSignal,
  };
}

export const browserSignal: Signal = {
  isThere: () => navigator.onLine,
  subscribe(listener) {
    const listening = new AbortController();
    const { signal } = listening;
    window.addEventListener("online", listener, { signal });
    window.addEventListener("offline", listener, { signal });
    return () => listening.abort();
  },
};
