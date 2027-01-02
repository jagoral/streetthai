import type { Clock } from "../../billing/clock.ts";
import type { AreaStorage } from "../../lib/area.ts";
import type { SettingStorage } from "../../lib/device-switch.ts";
import { createDiary, type Diary } from "../days/diary.ts";
import type { MetDaysStore } from "../old-lines/met-days.ts";
import { createLineMemory, type LineMemory } from "./line-memory.ts";
import { createLettersTold, type LettersTold } from "./letters-told.ts";
import { createSpokenToday, type SpokenToday } from "./spoken-today.ts";
import { createTalkSwitches, type TalkSwitches } from "./talk-switches.ts";
import { createTalksDone, type TalksDone } from "./talks-done.ts";

/** What the Learner has said, told and finished, and how they talk. The Daily Talk writes it, and *My days* too. */
export interface TalkMemory {
  readonly diary: Diary;
  readonly lineMemory: LineMemory;
  readonly talksDone: TalksDone;
  readonly switches: TalkSwitches;
  readonly lettersTold: LettersTold;
  readonly spokenToday: SpokenToday;
}

export interface TalkMemoryOptions {
  /** What belongs to the person who uses this browser now. */
  readonly openStorage: () => AreaStorage;
  /** The settings of the device. */
  readonly openDeviceStorage: () => SettingStorage;
  readonly clock: Pick<Clock, "now">;
  readonly metDays: Pick<MetDaysStore, "read" | "daysAway">;
}

/** A line that is said at 23:50 comes back on the next day of the Learner, so the line memory counts by the diary. */
export function createTalkMemory({
  openStorage,
  openDeviceStorage,
  clock,
  metDays,
}: TalkMemoryOptions): TalkMemory {
  const diary = createDiary(openStorage, clock);
  const { read, daysAway } = metDays;
  return {
    diary,
    lineMemory: createLineMemory(openStorage, { read, daysAway, today: diary.today }),
    talksDone: createTalksDone(openStorage),
    switches: createTalkSwitches(openDeviceStorage),
    lettersTold: createLettersTold(openDeviceStorage),
    spokenToday: createSpokenToday(diary.today),
  };
}

const ofApps = new WeakMap<TalkMemoryOptions["openStorage"], TalkMemory>();

/** The one that every page of an app shares, so that each sees at once what another one wrote. */
export function talkMemoryOfApp(options: TalkMemoryOptions): TalkMemory {
  const known = ofApps.get(options.openStorage);
  if (known !== undefined) return known;
  const made = createTalkMemory(options);
  ofApps.set(options.openStorage, made);
  return made;
}
