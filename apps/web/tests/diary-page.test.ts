import { assert, property, constantFrom, subarray } from "fast-check";
import { expect, test } from "vitest";
import {
  daysNextTo,
  daysToHear,
  diaryPage,
  type DiaryPage,
  type MonthOnPage,
  type WholePage,
} from "../src/features/days/diary-page.ts";
import type { DiaryNow } from "../src/features/days/diary.ts";
import type { Told } from "../src/features/days/diary-entry.ts";
import {
  aDay,
  anyDiary,
  dayTold,
  dayWithoutLine,
  DiaryPhone,
  personHeard,
  talkHeld,
} from "./diary-samples.ts";

const runs = { seed: 20_270_102, numRuns: 200 };
const nothingElse = { linesLearned: 0, talksHeld: new Set<string>(), opened: new Set<string>() };

function told(...all: readonly Told[]): DiaryNow {
  const diary = new DiaryPhone().start();
  for (const one of all) diary.tell(one);
  return diary.read();
}

function whole(page: DiaryPage): WholePage {
  if (page.state !== "days") throw new Error(`the page is ${page.state}`);
  return page;
}

function monthsOf({ rows }: WholePage): readonly MonthOnPage[] {
  return rows.flatMap((row) => (row.kind === "month" ? row : row.months));
}

function firstDaysOf(month: string, count: number): readonly Told[] {
  return Array.from({ length: count }, (_, place) =>
    dayTold(`${month}-${String(place + 1).padStart(2, "0")}`, { word: `${month} ${place + 1}` }),
  );
}

function idsOn(page: DiaryPage) {
  if (page.state === "first-day") return { onTop: [page.entry.id], below: [] };
  if (page.state !== "days") return { onTop: [], below: [] };
  return {
    onTop: page.top === undefined ? [] : [page.top.entry.id],
    below: monthsOf(page).flatMap(({ entries }) => entries.map(({ id }) => id)),
  };
}

const names = (page: WholePage) => page.rows.map(({ name }) => name);
const daysIn = (month: MonthOnPage | undefined) => month?.entries.map(({ day }) => day);

test("rule 9: on 2 January the sea of 28 November stands on top, and not 1 January", () => {
  const now = told(dayTold("2026-11-28"), dayTold("2027-01-01"));
  const { top } = whole(diaryPage(now, { ...nothingElse, today: "2027-01-02" }));
  expect(top).toMatchObject({
    entry: { day: "2026-11-28" },
    words: "Five weeks ago you told Ploy:",
  });
});

test.each([
  ["2027-11-28", "A year ago you told Ploy:"],
  ["2027-05-28", "Six months ago you told Ploy:"],
  ["2027-02-28", "Three months ago you told Ploy:"],
  ["2027-01-28", "Two months ago you told Ploy:"],
  ["2026-12-28", "A month ago you told Ploy:"],
  ["2026-12-26", "Four weeks ago you told Ploy:"],
  ["2026-12-05", "A week ago you told Ploy:"],
  ["2026-12-04", "On your first day you told Ploy:"],
])("rule 9: on %s the only old day stands under “%s”", (today, words) => {
  const now = told(dayTold("2026-11-28"), dayWithoutLine("2026-11-29"));
  expect(whole(diaryPage(now, { ...nothingElse, today })).top?.words).toBe(words);
});

test("rule 9: a month without that date is passed over, and the longest time comes first", () => {
  const now = told(dayTold("2026-09-30"), dayTold("2027-03-03"), dayTold("2027-02-24"));
  const { top } = whole(diaryPage(now, { ...nothingElse, today: "2027-03-31" }));
  expect(top?.entry.day, "six months ago was the 30th, and not the 31st").toBe("2027-02-24");
});

test("rule 9: another old day stands on top on the next day, and the same one all day long", () => {
  const phone = new DiaryPhone();
  const diary = phone.start();
  for (const day of ["2026-11-01", "2026-11-28", "2026-12-05", "2026-11-29"])
    diary.tell(dayTold(day));
  const topOn = (today: string) => {
    phone.day = today;
    const page = whole(diaryPage(diary.read(), { ...nothingElse, today: diary.today() }));
    if (page.top !== undefined) diary.showedOnTop(page.top.entry.day);
    return page.top?.entry.day;
  };
  expect([topOn("2027-01-02"), topOn("2027-01-02")]).toEqual(["2026-11-28", "2026-11-28"]);
  expect(topOn("2027-01-28"), "two months ago, and it was the last one").toBe("2026-11-01");
  expect(topOn("2027-01-29")).toBe("2026-11-29");
});

test("rule 9: somebody with one old day sees it again, because there is no other", () => {
  const diary = new DiaryPhone().start();
  diary.tell(dayTold("2026-11-02"));
  diary.tell(dayTold("2026-12-30"));
  diary.showedOnTop("2026-11-02");
  const now = diary.read();
  expect(whole(diaryPage(now, { ...nothingElse, today: "2027-01-03" })).top?.entry.day).toBe(
    "2026-11-02",
  );
});

test("rule 8: every day stands once, so the one on top is not in the list below", () => {
  const now = told(dayTold("2026-11-02"), dayTold("2026-11-03"));
  const page = whole(diaryPage(now, { ...nothingElse, today: "2026-11-05" }));
  expect(page.top?.entry.day).toBe("2026-11-02");
  expect(monthsOf(page).map(daysIn)).toEqual([["2026-11-03"]]);
});

test("rules 7 and 8: with everything opened, each entry that is stored stands once, in the order of the diary", () => {
  assert(
    property(anyDiary, aDay, (all, today) => {
      const now = told(...all);
      const ids = now.entries.map(({ id }) => id);
      const opened = new Set(now.entries.flatMap(({ day }) => [day.slice(0, 4), day.slice(0, 7)]));
      const page = diaryPage(now, { ...nothingElse, today, opened });
      const { onTop, below } = idsOn(page);
      expect(below).toEqual(ids.filter((id) => !onTop.includes(id)));
      expect(onTop.length + below.length).toBe(ids.length);
    }),
    runs,
  );
});

test("rule 7: what a tap would still show is counted, so nothing is left out without a word", () => {
  const months = ["2026-11", "2026-12", "2027-01", "2026", "2027"];
  assert(
    property(
      anyDiary,
      aDay,
      subarray(months),
      constantFrom("2027-01-02", "2029-06-01"),
      (all, _, open, today) => {
        const now = told(...all);
        const page = diaryPage(now, { ...nothingElse, today, opened: new Set(open) });
        if (page.state !== "days") return;
        const below = page.rows.reduce((sum, row) => sum + row.hidden, 0);
        const shown = monthsOf(page).reduce((sum, { entries }) => sum + entries.length, 0);
        const inYears = page.rows.flatMap((row) => (row.kind === "year" ? row.months : []));
        const hiddenInYears = inYears.reduce((sum, { hidden }) => sum + hidden, 0);
        const onTop = page.top === undefined ? 0 : 1;
        expect(shown + below + hiddenInYears + onTop).toBe(now.entries.length);
      },
    ),
    runs,
  );
});

test("rule 7: days 1, 2 and 30 are three entries, and only the month stands between them", () => {
  const now = told(...["2026-12-01", "2026-12-02", "2026-12-30"].map((day) => dayTold(day)));
  const page = whole(diaryPage(now, { ...nothingElse, today: "2026-12-31" }));
  expect(page.top?.entry.day, "exactly four weeks ago is 3 December").toBe("2026-12-01");
  expect(names(page)).toEqual(["December"]);
  expect(monthsOf(page).map(daysIn)).toEqual([["2026-12-30", "2026-12-02"]]);
  expect(JSON.stringify(page.rows)).not.toMatch(/days? (ago|without|missed)/);
});

test("this month is open, the month before has its seven newest, and older ones are closed", () => {
  const now = told(
    ...firstDaysOf("2026-11", 9),
    ...firstDaysOf("2026-12", 9),
    ...firstDaysOf("2027-01", 2),
  );
  const closed = whole(diaryPage(now, { ...nothingElse, today: "2027-01-02" }));
  const [january, december, november] = monthsOf(closed);
  expect(january).toMatchObject({ name: "January", stands: "whole", hidden: 0, canBeHeard: false });
  expect(december).toMatchObject({
    name: "December",
    stands: "newest",
    hidden: 2,
    canBeHeard: true,
  });
  expect(daysIn(december)).toEqual([9, 8, 7, 6, 5, 4, 3].map((day) => `2026-12-0${day}`));
  expect(november).toMatchObject({
    name: "November",
    stands: "closed",
    entries: [],
    canBeHeard: true,
  });
  expect(november?.pictures).toHaveLength(4);

  const opened = new Set(["2026-11", "2026-12"]);
  const all = monthsOf(whole(diaryPage(now, { ...nothingElse, today: "2027-01-02", opened })));
  expect(all.map(({ stands, entries }) => [stands, entries.length])).toEqual([
    ["whole", 2],
    ["whole", 9],
    ["whole", 8],
  ]);
});

test("after a month away February stands over January, and after a longer time something still stands open", () => {
  const now = told(
    dayTold("2026-12-05"),
    ...[1, 2, 3, 4, 5, 6, 7, 8].map((day) => dayTold(`2027-01-0${day}`)),
  );
  const inMay = whole(diaryPage(now, { ...nothingElse, today: "2027-05-20" }));
  expect(
    monthsOf(inMay).map(({ name, stands, entries }) => [name, stands, entries.length]),
  ).toEqual([
    ["January", "newest", 7],
    ["December", "closed", 0],
  ]);
  const back = told(dayTold("2026-12-05"), dayTold("2027-01-01"), dayTold("2027-02-03"));
  expect(names(whole(diaryPage(back, { ...nothingElse, today: "2027-02-05" })))).toEqual([
    "February",
    "January",
    "December",
  ]);
});

test("rule 10: a closed month with a whole talk and three days shows three pictures, and none of the talk", () => {
  const now = told(
    dayTold("2026-11-02"),
    talkHeld("2026-11-10"),
    dayTold("2026-11-11", { word: "a book" }),
    dayTold("2026-11-12", { word: "a film" }),
    dayTold("2027-01-01"),
  );
  const [, november] = monthsOf(whole(diaryPage(now, { ...nothingElse, today: "2027-01-02" })));
  expect(november?.stands).toBe("closed");
  expect(november?.pictures.map(({ word }) => word)).toEqual(["a film", "a book", "the sea"]);
});

test("the pictures of a closed month are first the words that come once in the whole diary, then the newest", () => {
  const words = ["an island", "work", "the sea", "work", "noodles", "work"];
  const now = told(
    ...words.map((word, place) => dayTold(`2026-10-0${place + 1}`, { word })),
    dayTold("2027-01-01", { word: "noodles" }),
    dayTold("2026-11-02", { word: "work" }),
  );
  const october = monthsOf(whole(diaryPage(now, { ...nothingElse, today: "2027-01-02" }))).at(-1);
  expect(october?.pictures.map(({ word }) => word)).toEqual([
    "the sea",
    "an island",
    "work",
    "noodles",
  ]);
});

test("the year stands at a month as soon as the month comes twice", () => {
  const now = told(dayTold("2026-11-02"), dayTold("2026-12-02"), dayTold("2027-11-01"));
  expect(names(whole(diaryPage(now, { ...nothingElse, today: "2027-11-20" })))).toEqual([
    "November 2027",
    "December",
    "November 2026",
  ]);
});

test("a year whose last month is more than twelve months ago is one row, and its months open inside", () => {
  const now = told(
    dayTold("2026-11-02", { word: "an island" }),
    dayTold("2026-11-05", { word: "a book" }),
    dayTold("2026-12-02", { word: "a film" }),
    dayTold("2027-12-30"),
    dayTold("2028-01-02"),
  );
  const inDecember = whole(diaryPage(now, { ...nothingElse, today: "2027-12-31" }));
  expect(names(inDecember)).not.toContain("2026");

  const ask = { ...nothingElse, today: "2028-01-21" };
  const page = whole(diaryPage(now, ask));
  expect(names(page)).toEqual(["January", "December 2027", "2026"]);
  expect(page.rows.at(-1)).toMatchObject({ kind: "year", hidden: 2, months: [] });
  expect(page.rows.at(-1)?.pictures.map(({ word }) => word)).toEqual([
    "a film",
    "a book",
    "an island",
  ]);

  const open = whole(diaryPage(now, { ...ask, opened: new Set(["2026", "2026-11"]) }));
  expect(open.rows.at(-1)).toMatchObject({
    hidden: 0,
    months: [
      { name: "December 2026", stands: "closed", hidden: 1 },
      { name: "November", stands: "whole", hidden: 0 },
    ],
  });
});

test("before the first talk, with what came along, and after one day the page is another one", () => {
  const ask = { ...nothingElse, today: "2026-11-02" };
  expect(diaryPage(told(), ask)).toEqual({ state: "empty" });
  expect(diaryPage(told(), { ...ask, linesLearned: 54 })).toEqual({
    state: "came-along",
    inAll: [{ of: "lines", count: 54, words: "lines learned" }],
  });
  const one = told(dayTold("2026-11-02"));
  expect(diaryPage(one, ask)).toEqual({ state: "first-day", entry: one.entries[0] });
  expect(diaryPage(told(talkHeld("2026-11-02")), ask).state).toBe("days");
});

test("in all counts whole talks of every phone, real people and lines, and leaves out what is not there", () => {
  const now = told(
    talkHeld("2026-11-10"),
    talkHeld("2026-12-10"),
    talkHeld("2026-12-23", { talk: "air-con" }),
    personHeard("2026-12-29"),
  );
  const ask = { ...nothingElse, today: "2027-01-02", talksHeld: new Set(["lunch", "market"]) };
  const page = whole(diaryPage(now, { ...ask, linesLearned: 1 }));
  expect(page.inAll).toEqual([
    { of: "talks", count: 3, words: "whole talks from memory" },
    { of: "people", count: 1, words: "real person you heard" },
    { of: "lines", count: 1, words: "line learned" },
  ]);
  expect(page.talksBeforeThisPhone).toEqual(["market"]);
  const without = whole(diaryPage(told(dayTold("2026-12-01"), dayTold("2026-12-02")), ask));
  expect(without.inAll.map(({ of }) => of)).toEqual(["talks"]);
});

test("the earlier and the later day pass over talks and people, and the ends have none", () => {
  const { entries } = told(
    dayTold("2026-11-02"),
    talkHeld("2026-11-10"),
    dayTold("2026-11-28"),
    personHeard("2026-12-01"),
    dayTold("2026-12-05", { line: "word-noodles" }),
    dayTold("2026-12-05", { line: "delicious" }),
  );
  const days = entries.filter(({ kind }) => kind === "day");
  const nextTo = (place: number) => {
    const { earlier, later } = daysNextTo(entries, days[place]?.id ?? "");
    return [earlier?.id, later?.id];
  };
  expect(days).toHaveLength(4);
  expect(nextTo(0)).toEqual([days[1]?.id, undefined]);
  expect(nextTo(1)).toEqual([days[2]?.id, days[0]?.id]);
  expect(nextTo(3)).toEqual([undefined, days[2]?.id]);
});

test("Hear December plays its days as they were lived, and only those whose sound is on the phone", () => {
  const { entries } = told(
    dayTold("2026-12-25", { line: "core-meet-a-friend" }),
    dayTold("2026-12-01", { line: "word-noodles" }),
    dayTold("2026-12-01", { line: "delicious" }),
    dayTold("2026-12-03", { line: "not-here" }),
    dayWithoutLine("2026-12-04", { ownWord: "lasagne" }),
    personHeard("2026-12-10"),
    dayTold("2026-11-28"),
  );
  expect(
    daysToHear(entries, "2026-12", (line) => line !== "not-here").map(({ line }) => line),
  ).toEqual(["word-noodles", "delicious", "core-meet-a-friend"]);
});
