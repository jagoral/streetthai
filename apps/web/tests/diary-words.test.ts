import { expect, test } from "vitest";
import { asksToKeepCopy, copyWords, rowWords } from "../src/features/days/diary-words.ts";
import { longDate, shortDate } from "../src/features/days/day-words.ts";
import { dayTold, DiaryPhone, personHeard, talkHeld } from "./diary-samples.ts";

test("a row says what was told, and below it when, with the second sentence of that Evening", () => {
  const diary = new DiaryPhone().start();
  const more = { line: "worn-out", english: "I'm tired now, I want to rest." };
  diary.tell(dayTold("2026-12-28", { english: "Nothing much.", more }));
  diary.tell(dayTold("2026-12-27", { english: "Noodles." }));
  diary.tell(personHeard("2026-11-05"));
  const caught = { who: "A neighbour", english: "hungry", caught: "word" } as const;
  diary.tell(personHeard("2026-11-04", caught));
  diary.tell(talkHeld("2026-11-03", { name: "At the market" }));
  const { isFromMemory: _, ...withHelp } = talkHeld("2026-11-02");
  diary.tell(withHelp);

  expect(diary.read().entries.map(rowWords)).toEqual([
    { title: "Nothing much.", below: "28 Dec, “I'm tired now, I want to rest.”" },
    { title: "Noodles.", below: "27 Dec" },
    { title: "“I've eaten already.”", below: "A colleague, for real, 5 Nov" },
    { title: "“… hungry …”", below: "A neighbour, for real, one word you caught, 4 Nov" },
    { title: "At the market", below: "A whole talk without help, 3 Nov" },
    { title: "Lunch with Ploy", below: "A whole talk, 2 Nov" },
  ]);
  expect([longDate("2026-11-28"), longDate("2026-11-02"), shortDate("2027-02-03")]).toEqual([
    "Saturday 28 November",
    "Monday 2 November",
    "3 Feb",
  ]);
});

test("rule 28: the date of a copy stays, and says when newer days are not in it", () => {
  const phone = new DiaryPhone();
  const diary = phone.start();
  phone.day = "2026-12-31";
  diary.tell(dayTold("2026-12-31"));
  const words = (today = diary.today()) => copyWords(diary.read(), { today, isOnLaptop: false });
  expect(words()).toBe("No copy yet. A lost phone takes them along.");
  expect(copyWords(diary.read(), { today: diary.today(), isOnLaptop: true })).toBe("No copy yet.");

  diary.keptCopy({ day: "2026-12-31", at: new Date("2026-12-31T20:00:00").getTime() });
  expect(words()).toBe("Last copy: 31 December.");
  phone.day = "2027-02-03";
  diary.tell(dayTold("2027-02-03"));
  expect(phone.start().read().lastCopy?.day).toBe("2026-12-31");
  expect(words()).toBe("Last copy: 31 December. Newer days are not in it.");
  expect(words("2028-01-10")).toBe("Last copy: 31 December 2026. Newer days are not in it.");
});

test("from the seventh day on the page asks once for a copy on a phone, and on a laptop until there is one", () => {
  const diary = new DiaryPhone().start();
  const asks = () =>
    [false, true].map((isOnLaptop) => asksToKeepCopy(diary.read(), { isOnLaptop }));
  for (const day of [1, 2, 3, 4, 5, 6]) diary.tell(dayTold(`2026-11-0${day}`));
  diary.tell(dayTold("2026-11-06", { line: "word-noodles" }));
  expect(asks()).toEqual([false, false]);
  diary.tell(dayTold("2026-11-07"));
  expect(asks()).toEqual([true, true]);
  diary.saidNotNow();
  expect(asks()).toEqual([false, true]);
  diary.keptCopy({ day: "2026-11-07", at: 1 });
  expect(asks()).toEqual([false, false]);
});
