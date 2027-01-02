import { expect, test } from "vitest";
import { lastCopyKey } from "../src/features/days/diary-keys.ts";
import { readCopy } from "../src/features/days/copy-data.ts";
import { createDiary } from "../src/features/days/diary.ts";
import { makeCopy } from "../src/features/days/make-copy.ts";
import { storageBehind } from "../src/lib/area.ts";
import { beforeLearning, isLearnedIn, keysIn } from "../src/lib/area-owners.ts";
import { copyEntered } from "../src/sync/entered.ts";
import { dayTold, DiaryPhone, personHeard, talkHeld } from "./diary-samples.ts";
import { mapStorage } from "./map-storage.ts";
import { Household } from "./people-walks.ts";

/** One phone that Ann and Bo use. Each step is what the app does after a tap. */
async function onePhone(
  ...steps: readonly (readonly [what: string, who: "ann" | "bo" | "guest"])[]
) {
  const phone = new Household();
  await phone.start();
  const go = async (what: string, who: "ann" | "bo" | "guest") => {
    await phone.steps[what]?.(who);
    await phone.loadWhenAsked();
    phone.check();
    expect(phone.faults.join("; "), `after ${what}`).toBe("");
  };
  for (const [what, who] of steps) await go(what, who);
  const days = () =>
    phone.tab.diary
      .read()
      .entries.flatMap((entry) => (entry.kind === "day" ? (entry.line ?? "") : []));
  return { phone, go, days };
}

test("a day counts as learned: it never goes to whoever signs in without a question", () => {
  const phone = new DiaryPhone();
  phone.start().tell(dayTold("2027-01-02"));
  const all = mapStorage(phone.local);
  expect(isLearnedIn(all, "")).toBe(true);
  expect(keysIn(all, "").some((key) => beforeLearning.has(key))).toBe(false);
});

test("what a guest told stands in front of nobody else, and is theirs again after their own sign-in", async () => {
  const { phone, go, days } = await onePhone(["tell a day", "ann"], ["sign in", "bo"]);
  const question = await phone.tab.sync.findUnclaimed();
  expect(question?.found).toMatchObject({ phrases: [], isOnlyAboutThem: true });
  await go("answer", "bo");
  expect(days()).toEqual([]);
  await go("tell a day", "bo");
  await go("sign out", "bo");
  expect(days()).toEqual([]);

  await go("sign in", "ann");
  await go("answer", "ann");
  expect(days()).toEqual(["day-0"]);
});

test("a day told with other lines goes with the answer about them, and the question says so", async () => {
  const { phone, go, days } = await onePhone(
    ["be checked on a line", "ann"],
    ["tell a day", "ann"],
    ["sign in", "ann"],
  );
  const question = await phone.tab.sync.findUnclaimed();
  expect(question?.found).toMatchObject({ phrases: ["line-0"], hasNameToo: true });
  await go("answer", "ann");
  expect(days()).toEqual(["day-1"]);
});

test("a sign-out hides the days of a person, and the next sign-in on this phone brings them back", async () => {
  const { go, days } = await onePhone(
    ["sign in", "ann"],
    ["learn", "ann"],
    ["tell a day", "ann"],
    ["sign out", "ann"],
  );
  expect(days()).toEqual([]);
  await go("start", "guest");
  await go("sign in", "bo");
  expect(days()).toEqual([]);
  await go("sign out", "bo");
  await go("start", "guest");
  await go("sign in", "ann");
  expect(days()).toEqual(["day-1"]);
});

test("a no to what somebody else did in the area of a person parts their days, and none is lost", async () => {
  const { phone, go, days } = await onePhone(
    ["sign in", "ann"],
    ["tell a day", "ann"],
    ["start", "ann"],
  );
  phone.tab.diary.keptCopy({ day: "2026-12-27", at: 1 });
  for (const [what, who] of [
    ["sign out in the old tab", "ann"],
    ["start", "guest"],
    ["tell a day", "bo"],
    ["sign in", "ann"],
    ["answer", "ann"],
  ] as const)
    await go(what, who);
  expect(days()).toEqual(["day-0"]);
  expect(
    phone.tab.area.openStorage().getItem(lastCopyKey),
    "the date of a copy stays",
  ).not.toBeNull();

  await go("sign out", "ann");
  await go("sign in", "bo");
  await go("answer", "bo");
  expect(days()).toEqual(["day-1"]);
});

test("when another person signs in after a session has ended, each of them finds only their own days", async () => {
  const { go, days } = await onePhone(
    ["sign in", "ann"],
    ["tell a day", "ann"],
    ["start", "ann"],
    ["sign out in the old tab", "ann"],
    ["start", "guest"],
    ["tell a day", "bo"],
    ["sign in", "bo"],
    ["answer", "bo"],
  );
  expect(days()).toEqual(["day-1"]);
  await go("sign out", "bo");
  await go("start", "guest");
  await go("sign in", "ann");
  expect(days()).toEqual(["day-0"]);
});

test("a yes brings all days of an area along, and writes over none", () => {
  const all = mapStorage();
  const [guest, own] = ["area-guest:", "area-own:"];
  const diaryIn = (prefix: string) =>
    createDiary(() => storageBehind(all, prefix), { now: () => new Date(2027, 0, 2) });
  diaryIn(guest).tell(dayTold("2027-01-01", { english: "Of the guest." }));
  diaryIn(guest).tell(dayTold("2026-12-01"));
  diaryIn(own).tell(dayTold("2027-01-01", { english: "Of the owner." }));
  copyEntered(all, guest, own);
  expect(diaryIn(own).read().entries).toMatchObject([
    { english: "Of the owner." },
    { day: "2026-12-01" },
  ]);
});

test("rule 13: nothing of a full diary is in any request of an exchange", async () => {
  const { phone, go } = await onePhone(["sign in", "ann"], ["learn", "ann"]);
  const told = [
    dayTold("2026-12-27", {
      evening: 31,
      english: "I had lasagne with Uncle Somchai.",
      line: "the-line-of-the-day",
      ownWord: "lasagne",
      picture: "food/own-dish",
      word: "the word of the day",
      question: "What did you have?",
      more: { line: "the-second-line", english: "It was really delicious." },
    }),
    personHeard("2026-12-27", { who: "A neighbour", english: "hungry", line: "the-heard-line" }),
    talkHeld("2026-12-27", { talk: "the-whole-talk", name: "Lunch with Ploy", to: "Ploy" }),
  ];
  for (const one of told) phone.tab.diary.tell(one);
  phone.tab.diary.keptCopy({ day: "2026-12-27", at: 1 });
  const before = phone.sent.length;
  await go("be checked on a line", "ann");
  await go("start", "ann");
  await go("the signal comes", "ann");
  await go("sign out", "ann");
  await go("sign in", "ann");

  expect(phone.sent.length).toBeGreaterThan(before + 1);
  const sent = phone.sent.join("\n").toLowerCase();
  expect(sent).toContain("line-1");
  const ofTheApp = new Set(["kind", "day", "caught"]);
  const secrets = told
    .flatMap((entry) => Object.entries(entry))
    .filter(([name]) => !ofTheApp.has(name))
    .flatMap(([, value]) => (typeof value === "object" ? Object.values(value) : [value]))
    .filter((value) => typeof value === "string");
  expect(secrets.length).toBeGreaterThan(15);
  expect(secrets.filter((text) => sent.includes(text.toLowerCase()))).toEqual([]);
  expect(sent).not.toContain("streetthai.days");
});

test("the days of an old phone that somebody opened before a sign-in are asked about too", async () => {
  const old = new DiaryPhone();
  old.start().tell(dayTold("2026-11-28"));
  const { html } = await makeCopy({
    entries: old.start().read().entries,
    today: "2027-01-02",
    now: new Date(2027, 0, 2),
    voice: "male",
    lineOf: () => undefined,
    loadPicture: async () => undefined,
    pictureColours: "",
    loadClip: async () => undefined,
  });
  expect(readCopy(html)?.entries).toHaveLength(1);
  const { phone, go } = await onePhone();
  phone.tab.diary.openCopy(html);
  await go("sign in", "bo");
  expect((await phone.tab.sync.findUnclaimed())?.found.isOnlyAboutThem).toBe(true);
  await (await phone.tab.sync.findUnclaimed())?.yes();
  await go("start", "bo");
  expect(phone.tab.diary.read().entries).toMatchObject([{ day: "2026-11-28" }]);
  expect(storageBehind(phone.all, phone.tab.area.prefix()).getItem(lastCopyKey)).not.toBeNull();
});
