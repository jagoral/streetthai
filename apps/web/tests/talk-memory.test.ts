import { expect, test } from "vitest";
import { networkClips } from "../src/audio/kept-clips.ts";
import { createMetDaysStore } from "../src/features/old-lines/met-days.ts";
import { talkMemoryOfApp } from "../src/features/daily-talk/talk-memory.ts";
import { dailyTalkOfApp } from "../src/features/talk-page/daily-talk.ts";
import { mapStorage } from "./map-storage.ts";

function appOn(local = new Map<string, string>()) {
  const openStorage = () => mapStorage(local);
  const clock = { now: () => new Date("2027-01-02T19:00:00") };
  const metDays = createMetDaysStore(openStorage, clock);
  return { openStorage, openDeviceStorage: openStorage, clock, metDays };
}

test("what somebody tells in the talk stands in My days at once, without another look at the phone", () => {
  const app = appOn();
  const { diary } = talkMemoryOfApp(app);
  let seen: readonly string[] = [];
  diary.subscribe(() => {
    seen = diary.read().entries.map(({ kind }) => kind);
  });
  const talk = dailyTalkOfApp({ ...app, clips: networkClips });
  talk.diary.tell({
    kind: "day",
    day: "2027-01-02",
    to: "Ploy",
    picture: "days/sea",
    word: "the sea",
    english: "I went to the sea.",
  });
  expect(seen).toEqual(["day"]);
  expect(diary.read().entries).toEqual([expect.objectContaining({ picture: "days/sea" })]);
  expect(talkMemoryOfApp(appOn()).diary).not.toBe(diary);
});
