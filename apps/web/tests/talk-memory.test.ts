import { expect, test } from "vitest";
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
  const clips = { addresses: async () => new Set<string>(), need: async () => {} };
  const { diary } = talkMemoryOfApp(app);
  let changes = 0;
  diary.subscribe(() => (changes += 1));
  const talk = dailyTalkOfApp({ ...app, clips });
  talk.diary.tell({
    kind: "day",
    day: "2027-01-02",
    to: "Ploy",
    picture: "days/sea",
    word: "the sea",
    english: "I went to the sea.",
  });
  expect(changes).toBe(1);
  expect(diary.read().entries).toEqual([expect.objectContaining({ picture: "days/sea" })]);
  expect(talkMemoryOfApp(appOn()).diary).not.toBe(diary);
});
