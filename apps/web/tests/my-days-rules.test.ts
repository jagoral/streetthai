import { expect, test } from "vitest";
import { addressOfDay, addressOfTalk, dayAt, talkAt } from "../src/features/days/day-address.ts";
import { noteReturn } from "../src/features/days/day-return.ts";
import { createOpenedDays } from "../src/features/days/opened-days.ts";
import { otherDish, ownAnswer } from "../src/features/days/other-answer.ts";
import { createLineMemory } from "../src/features/daily-talk/line-memory.ts";
import { dayTold, DiaryPhone, personHeard, talkHeld } from "./diary-samples.ts";
import { mapStorage } from "./map-storage.ts";

test("an address names one day by its date alone, also when two things were told on it", () => {
  const phone = new DiaryPhone();
  const diary = phone.start();
  diary.tell(dayTold("2026-11-28", { evening: 1, ownWord: "Lasagne" }));
  diary.tell(dayTold("2026-11-28", { evening: 2, english: "I played games.", line: "word-games" }));
  diary.tell(personHeard("2026-11-28"));
  diary.tell(dayTold("2026-11-29", { evening: 3 }));
  const { entries } = diary.read();
  const days = entries.flatMap((entry) => (entry.kind === "day" ? entry : []));
  const addresses = days.map((day) => addressOfDay(entries, day));
  expect(addresses).toEqual(["2026-11-29", "2026-11-28.2", "2026-11-28"]);
  expect(addresses.map((address) => dayAt(entries, address))).toEqual(days);
  for (const nothing of ["", "2026-11-28.3", "2026-11-30", "lasagne"])
    expect(dayAt(entries, nothing)).toBeUndefined();
});

test("a whole talk is found by its date and its name, and without an address the newest one", () => {
  const diary = new DiaryPhone().start();
  diary.tell(talkHeld("2026-11-11", { talk: "lunch-with-ploy" }));
  diary.tell(talkHeld("2026-12-23", { talk: "air-con-is-broken" }));
  const { entries } = diary.read();
  const [newest, older] = entries.flatMap((entry) => (entry.kind === "talk" ? entry : []));
  expect(older && addressOfTalk(older)).toBe("2026-11-11.lunch-with-ploy");
  expect(talkAt(entries, "2026-11-11.lunch-with-ploy")).toBe(older);
  expect(talkAt(entries, "")).toBe(newest);
  expect(talkAt(entries, "2026-11-11.gone")).toBeUndefined();
});

test("rule 12: a day that is said counts as a return of its line once a day, and with help as unsure", () => {
  const local = new Map<string, string>();
  const clock = { day: "2027-01-01" };
  const metDays = { read: () => new Map(), daysAway: () => 0, today: () => clock.day };
  const memory = createLineMemory(() => mapStorage(local), metDays);
  const asked = () => memory.read().asked()[0];

  memory.record("hello", "passed");
  const kept = [...local];
  noteReturn(memory, { line: "hello", today: clock.day, hadHelp: false });
  expect([...local]).toEqual(kept);

  clock.day = "2027-01-02";
  noteReturn(memory, { line: "hello", today: clock.day, hadHelp: false });
  expect(asked()).toMatchObject({ passedOn: 2, last: "2027-01-02" });

  const today = [...local];
  noteReturn(memory, { line: "hello", today: clock.day, hadHelp: true });
  expect([...local]).toEqual(today);

  clock.day = "2027-01-03";
  noteReturn(memory, { line: "hello", today: clock.day, hadHelp: true });
  expect(asked()).toMatchObject({ passedOn: 2, last: "2027-01-03" });
});

test("a line that no check of this phone knows counts, as after a copy was opened on a new phone", () => {
  const local = new Map<string, string>();
  const metDays = { read: () => new Map(), daysAway: () => 0, today: () => "2027-01-02" };
  const memory = createLineMemory(() => mapStorage(local), metDays);
  noteReturn(memory, { line: "hello", today: "2027-01-02", hadHelp: false });
  expect(memory.read().asked()).toMatchObject([{ id: "hello", passedOn: 1 }]);
});

test("how to hold the button stands on the first three days that are opened, and on the first one after a week", () => {
  const local = new Map<string, string>();
  const opened = createOpenedDays(() => mapStorage(local));
  const shown = [
    "2027-01-02",
    "2027-01-02",
    "2027-01-03",
    "2027-01-04",
    "2027-01-10",
    "2027-01-17",
  ];
  expect(shown.map((today) => opened.open(today))).toEqual([true, true, true, false, false, true]);
  const again = createOpenedDays(() => mapStorage(local));
  expect(again.open("2027-01-17")).toBe(false);
});

test("a phone that keeps nothing says how to hold the button, and breaks nothing", () => {
  const opened = createOpenedDays(() => {
    throw new DOMException("blocked", "SecurityError");
  });
  expect([1, 2, 3, 4].map(() => opened.open("2027-01-02"))).toEqual([true, true, true, false]);
});

test("an own word becomes a sentence of its own, with the picture of a meal after a meal", () => {
  expect(ownAnswer("  lasagne ", "food/noodles")).toEqual({
    picture: "food/own-dish",
    word: "lasagne",
    english: "Lasagne.",
    ownWord: "lasagne",
  });
  expect(ownAnswer("I fixed my bike!", "days/sea")).toEqual({
    picture: "days/nothing-special",
    word: "I fixed my bike!",
    english: "I fixed my bike!",
    ownWord: "I fixed my bike!",
  });
  expect(ownAnswer("   ", "days/sea")).toBeUndefined();
  expect(ownAnswer("x".repeat(60), "dish/pad-thai")?.ownWord).toHaveLength(40);
  expect(otherDish({ slug: "pad-thai", name: "Pad thai" })).toEqual({
    picture: "dish/pad-thai",
    word: "pad thai",
  });
});
