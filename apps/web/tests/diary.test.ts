import { array, assert, constantFrom, integer, nat, property, record } from "fast-check";
import { expect, test } from "vitest";
import { createDiary } from "../src/features/days/diary.ts";
import { dayKeyPrefix } from "../src/features/days/diary-keys.ts";
import type { AreaStorage } from "../src/lib/area.ts";
import {
  anyDiary,
  anythingTold,
  dayTold,
  DiaryPhone,
  personHeard,
  talkHeld,
} from "./diary-samples.ts";
import { mapStorage } from "./map-storage.ts";

const runs = { seed: 20_270_102, numRuns: 150 };

test("what somebody tells stands in their diary after the next start, the newest first", () => {
  const phone = new DiaryPhone();
  const diary = phone.start();
  diary.tell(dayTold("2027-01-01", { english: "Noodles.", line: "word-noodles", evening: 39 }));
  diary.tell(dayTold("2027-01-02", { evening: 40 }));

  const { entries } = phone.start().read();
  expect(entries).toMatchObject([
    { day: "2027-01-02", evening: 40, english: "I went to the sea.", to: "Ploy" },
    { day: "2027-01-01", evening: 39, english: "Noodles." },
  ]);
});

test("on one date the whole talk stands first, then the real person, then the days, the last one told first", () => {
  const diary = new DiaryPhone().start();
  diary.tell(dayTold("2027-01-02", { line: "word-noodles", english: "Noodles." }));
  diary.tell(personHeard("2027-01-02"));
  diary.tell(dayTold("2027-01-02"));
  diary.tell(talkHeld("2027-01-02"));

  expect(
    diary.read().entries.map((entry) => ("english" in entry ? entry.english : entry.name)),
  ).toEqual(["Lunch with Ploy", "I've eaten already.", "I went to the sea.", "Noodles."]);
});

test("telling the same answer again in one Evening changes nothing, and adds a second sentence", () => {
  const phone = new DiaryPhone();
  const diary = phone.start();
  const told = dayTold("2027-01-02", { evening: 40 });
  diary.tell(told);
  const kept = phone.kept();
  const before = diary.read();
  diary.tell(told);
  expect(phone.kept()).toBe(kept);
  expect(diary.read()).toBe(before);

  const more = { line: "sea-is-beautiful", english: "The sea is so beautiful!" };
  diary.tell({ ...told, more });
  diary.tell(told);
  expect(diary.read().entries).toMatchObject([{ english: "I went to the sea.", more }]);

  diary.tell({ ...told, evening: 41 });
  diary.tell({ ...told, ownWord: "lasagne" });
  expect(diary.read().entries).toHaveLength(3);
});

test("a clock that was set back changes nothing in the order in which days were told", () => {
  const phone = new DiaryPhone();
  phone.start().tell(dayTold("2027-01-02", { line: "first" }));
  phone.day = "2026-12-30";
  phone.start().tell(dayTold("2027-01-02", { line: "second" }));

  expect(phone.start().read().entries).toMatchObject([{ line: "second" }, { line: "first" }]);
});

test("one entry that cannot be read is left out alone, and stays where it is", () => {
  const phone = new DiaryPhone();
  phone.start().tell(dayTold("2027-01-01"));
  for (const [name, text] of [
    ["broken", "{"],
    ["of-a-later-version", '{"kind":"song","day":"2027-01-02"}'],
    ["without-a-date", JSON.stringify({ ...dayTold("yesterday"), toldAt: 1 })],
  ] as const)
    phone.local.set(dayKeyPrefix + name, text);

  const diary = phone.start();
  diary.tell(dayTold("2027-01-02"));
  expect(diary.read().entries.map(({ day }) => day)).toEqual(["2027-01-02", "2027-01-01"]);
  expect(phone.local.get(`${dayKeyPrefix}of-a-later-version`)).toContain("song");
});

test("a line that a release has renamed has its id of today", () => {
  const phone = new DiaryPhone();
  const diary = phone.start();
  diary.tell(
    dayTold("2027-01-02", { line: "no-ice#1", more: { line: "no-ice", english: "No ice." } }),
  );
  diary.tell(dayTold("2027-01-02", { line: "less-ice#1" }));
  expect(diary.read().entries).toMatchObject([{ line: "less-ice#1", more: { line: "less-ice" } }]);
});

test("rule 15: taking out and undoing gives the same diary, byte for byte", () => {
  assert(
    property(anyDiary, nat(), nat(), (all, one, other) => {
      const phone = new DiaryPhone();
      const diary = phone.start();
      for (const told of all) diary.tell(told);
      const { entries } = diary.read();
      const before = [phone.kept(), JSON.stringify(entries)];
      const undo = [one, other].map((place) =>
        diary.takeOut(entries[place % Math.max(1, entries.length)]?.id ?? "nothing"),
      );
      const left = new Set([one, other].map((place) => place % Math.max(1, entries.length)));
      expect(diary.read().entries).toHaveLength(Math.max(0, entries.length - left.size));
      for (const back of undo.toReversed()) back();
      expect([phone.kept(), JSON.stringify(phone.start().read().entries)]).toEqual(before);
    }),
    runs,
  );
});

test("another answer takes the place of the one that was wrong, and its second sentence goes with it", () => {
  const phone = new DiaryPhone();
  const diary = phone.start();
  const question = "What did you do yesterday?";
  const more = { line: "sea-is-beautiful", english: "The sea is so beautiful!" };
  diary.tell(dayTold("2026-11-28", { evening: 27, question, more }));
  diary.tell(dayTold("2026-11-28", { evening: 27, line: "delicious", english: "It was good." }));
  const [, wrong] = diary.read().entries;

  diary.changeAnswer(wrong?.id ?? "", {
    picture: "days/stayed-home",
    word: "a day at home",
    english: "I stayed at home.",
    line: "at-the-weekend#1",
  });

  const { entries } = phone.start().read();
  expect(entries).toMatchObject([
    { english: "It was good." },
    { english: "I stayed at home.", evening: 27, question, to: "Ploy", toldAt: wrong?.toldAt },
  ]);
  expect(entries[1]).not.toHaveProperty("more");
  expect(entries).toHaveLength(2);
});

test("an answer that was told already that Evening stays as it is when a wrong one becomes the same", () => {
  const diary = new DiaryPhone().start();
  const more = { line: "delicious", english: "It was really delicious." };
  const rice = { picture: "food/fried-rice", word: "fried rice", english: "Fried rice." };
  diary.tell(dayTold("2027-01-02", { ...rice, line: "word-fried-rice", more }));
  diary.tell(dayTold("2027-01-02", { line: "word-noodles" }));
  const [wrong] = diary.read().entries;
  diary.changeAnswer(wrong?.id ?? "", { ...rice, line: "word-fried-rice" });
  expect(diary.read().entries).toMatchObject([{ english: "Fried rice.", more }]);
  expect(diary.read().entries).toHaveLength(1);

  const [only] = diary.read().entries;
  const other = { ...rice, picture: "dish/khao-pad", line: "word-fried-rice" };
  diary.changeAnswer(only?.id ?? "", other);
  expect(diary.read().entries).toMatchObject([{ picture: "dish/khao-pad" }]);
});

test("words that are empty are kept, and a date that is none is refused and not lost without a word", () => {
  const phone = new DiaryPhone();
  phone.start().tell(dayTold("2027-01-02", { ownWord: "", question: "" }));
  expect(phone.start().read().entries).toHaveLength(1);
  expect(() => phone.start().tell(dayTold("yesterday"))).toThrow("yesterday");
  expect(phone.local.size).toBe(1);
});

test("2,000 entries are the most, also when all of them are whole talks", () => {
  const phone = new DiaryPhone();
  for (let count = 0; count < 2004; count += 1)
    phone.local.set(
      `${dayKeyPrefix}${count}`,
      JSON.stringify({ ...talkHeld("2026-12-05", { talk: `talk-${count}` }), toldAt: count }),
    );
  phone.start().tell(talkHeld("2026-12-06"));
  const left = phone
    .start()
    .read()
    .entries.map(({ toldAt }) => toldAt);
  expect(left).toHaveLength(2000);
  expect(Math.min(...left)).toBe(5);
});

test("after 2,000 entries the oldest month keeps its whole talks, its real people and its four pictures", () => {
  const phone = new DiaryPhone();
  const diary = phone.start();
  diary.tell(talkHeld("2026-11-03"));
  diary.tell(personHeard("2026-11-04"));
  for (let day = 1; day <= 30; day += 1)
    diary.tell(dayTold(`2026-11-${String(day).padStart(2, "0")}`, { word: `thing ${day}` }));
  for (let count = 0; count < 1968; count += 1)
    phone.local.set(
      `${dayKeyPrefix}${count}`,
      JSON.stringify({ ...dayTold("2026-12-05", { line: `line-${count}` }), toldAt: count }),
    );
  expect(diary.read().entries).toHaveLength(2000);

  diary.tell(dayTold("2027-01-02"));

  const { entries } = phone.start().read();
  const november = entries.filter(({ day }) => day < "2026-12");
  expect(november.map(({ kind, day }) => `${kind} ${day}`)).toEqual([
    "day 2026-11-30",
    "day 2026-11-29",
    "day 2026-11-28",
    "day 2026-11-27",
    "real 2026-11-04",
    "talk 2026-11-03",
  ]);
  expect(entries).toHaveLength(2001 - 26);
});

test("a browser that keeps nothing, or has no room, keeps the days until the app closes", () => {
  const blocked = createDiary(
    () => {
      throw new DOMException("blocked", "SecurityError");
    },
    { now: () => new Date(2027, 0, 2, 19) },
  );
  blocked.tell(dayTold("2027-01-02"));
  expect(blocked.read().entries).toHaveLength(1);
  blocked.takeOut(blocked.read().entries[0]?.id ?? "");
  expect(blocked.read().entries).toEqual([]);

  const phone = new DiaryPhone();
  const diary = phone.start();
  diary.tell(dayTold("2026-12-31"));
  phone.room = 0;
  diary.tell(dayTold("2027-01-01"));
  const [, wrong] = diary.read().entries;
  const answer = { picture: "days/book", word: "a book", english: "I read.", line: "word-reading" };
  diary.changeAnswer(wrong?.id ?? "", answer);
  expect(diary.read().entries).toMatchObject([{ day: "2027-01-01" }, { english: "I read." }]);
  expect(phone.start().read().entries, "nothing is lost for it").toMatchObject([
    { day: "2026-12-31", english: "I went to the sea." },
  ]);

  phone.room = Infinity;
  diary.tell(dayTold("2027-01-02"));
  expect(phone.start().read().entries).toHaveLength(3);
});

test("a page hears of each change, and reads the same diary while nothing changes", () => {
  const phone = new DiaryPhone();
  const diary = phone.start();
  let heard = 0;
  const stop = diary.subscribe(() => (heard += 1));
  diary.tell(dayTold("2027-01-02"));
  expect(heard).toBe(1);
  expect(diary.read()).toBe(diary.read());

  phone.start().tell(dayTold("2027-01-01"));
  expect(diary.read().entries).toHaveLength(2);
  diary.refresh();
  expect(heard).toBe(2);
  stop();
  diary.refresh();
  expect(heard).toBe(2);
});

/** A tab to which the writes of the other ones come late, as between two processes of a browser. */
class LateTab {
  readonly shared: Map<string, string>;
  #seen: Map<string, string>;
  readonly diary;

  constructor(shared: Map<string, string>) {
    this.shared = shared;
    this.#seen = new Map(shared);
    this.diary = createDiary(() => this.#storage(), { now: () => new Date(2027, 0, 2, 19) });
  }

  #storage(): AreaStorage {
    return {
      ...mapStorage(this.#seen),
      setItem: (key, value) => {
        this.#seen.set(key, value);
        this.shared.set(key, value);
      },
      removeItem: (key) => {
        this.#seen.delete(key);
        this.shared.delete(key);
      },
    };
  }

  catchUp() {
    this.#seen = new Map(this.shared);
  }
}

test("two tabs take no day from each other, also when one hears late of the other", () => {
  const step = record({
    who: constantFrom(0 as const, 1 as const),
    what: constantFrom("tell", "tell", "tell", "take out", "catch up"),
    told: anythingTold,
    place: nat(),
    times: integer({ min: 1, max: 2 }),
  });
  assert(
    property(array(step, { maxLength: 40 }), (steps) => {
      const shared = new Map<string, string>();
      const tabs = [new LateTab(shared), new LateTab(shared)] as const;
      const expected = new Set<string>();
      for (const { who, what, told, place, times } of steps) {
        const tab = tabs[who];
        if (what === "catch up") tab.catchUp();
        const before = new Set(tab.diary.read().entries.map(({ id }) => id));
        if (what === "tell") {
          for (let time = 0; time < times; time += 1) tab.diary.tell(told);
          for (const { id } of tab.diary.read().entries) if (!before.has(id)) expected.add(id);
        }
        if (what === "take out") {
          const id = [...before][place % Math.max(1, before.size)];
          if (id === undefined) continue;
          tab.diary.takeOut(id);
          expected.delete(id);
          for (const other of tabs) other.catchUp();
        }
      }
      const left = new LateTab(shared).diary.read().entries.map(({ id }) => id);
      expect(left.toSorted()).toEqual([...expected].toSorted());
    }),
    runs,
  );
});
