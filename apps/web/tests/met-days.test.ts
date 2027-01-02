import { afterEach, expect, test } from "vitest";
import {
  createMetDaysStore,
  metDaysKey,
  type MetDaysStore,
} from "../src/features/met-days/met-days.ts";

const zone = process.env["TZ"];

afterEach(() => {
  if (zone === undefined) delete process.env["TZ"];
  else process.env["TZ"] = zone;
});

test("a line counts once on a day, and again on the next one, also after the app was closed", () => {
  const phone = device();
  phone.days.meet("a");
  phone.days.meet("a");
  expect(met(phone.days)).toEqual([["a", 1, "2026-01-05"]]);
  phone.at(new Date(2026, 0, 6, 9));
  phone.restart();
  phone.days.repeat("a");
  phone.days.repeat("a");
  expect(met(phone.days)).toEqual([["a", 2, "2026-01-06"]]);
});

test("a line that was met before the device kept days counts that day too", () => {
  const phone = device();
  phone.days.meet("a", true);
  expect(met(phone.days)).toEqual([["a", 2, "2026-01-05"]]);
});

test("a new day begins at midnight where the Learner is", () => {
  process.env["TZ"] = "Asia/Bangkok";
  const phone = device("2026-12-31T16:59:59Z");
  expect(phone.days.today()).toBe("2026-12-31");
  phone.at("2026-12-31T17:00:00Z");
  expect([phone.days.today(), phone.days.yesterday()]).toEqual(["2027-01-01", "2026-12-31"]);
});

test("the night that the clocks change is one day long", () => {
  process.env["TZ"] = "Europe/Warsaw";
  const phone = device("2026-10-24T12:00:00Z");
  phone.days.meet("a");
  phone.at("2026-10-25T22:30:00Z");
  expect([phone.days.yesterday(), phone.days.daysAway()]).toEqual(["2026-10-24", 1]);
});

test("a flight to the west does not count a line twice", () => {
  process.env["TZ"] = "Asia/Bangkok";
  const phone = device("2026-12-25T18:00:00Z");
  phone.days.meet("a");
  process.env["TZ"] = "America/Los_Angeles";
  phone.at("2026-12-26T01:00:00Z");
  expect(phone.days.today()).toBe("2026-12-25");
  phone.days.repeat("a");
  expect(met(phone.days)).toEqual([["a", 1, "2026-12-26"]]);
});

test("a day from a clock that was years ahead gives way once the line is met again", () => {
  const phone = device(new Date(2036, 0, 5, 9));
  phone.days.meet("a");
  phone.at(new Date(2026, 0, 5, 9));
  phone.days.repeat("a");
  phone.at(new Date(2026, 0, 6, 9));
  expect(met(phone.days)).toEqual([["a", 2, "2026-01-05"]]);
  expect(phone.days.daysAway()).toBe(1);
});

test("how long somebody was away stays the same all day", () => {
  const phone = device();
  expect(phone.days.daysAway()).toBeUndefined();
  phone.days.meet("a");
  expect(phone.days.daysAway()).toBeUndefined();
  phone.at(new Date(2026, 0, 13, 9));
  expect(phone.days.daysAway()).toBe(8);
  phone.days.meet("b");
  expect(phone.days.daysAway()).toBe(8);
});

test("a line that was not remembered stays noted until it is heard again", () => {
  const phone = device();
  phone.days.miss("a", true);
  expect(phone.days.missed().size, "a line that nobody met").toBe(0);
  phone.days.meet("a");
  phone.days.miss("a", true);
  phone.restart();
  expect([...phone.days.missed()]).toEqual(["a"]);
  phone.days.repeat("a");
  expect(phone.days.missed().size).toBe(0);
});

test("two open tabs lose nothing of each other, also what came back today", () => {
  const phone = device();
  phone.days.meet("a");
  const other = phone.anotherTab();
  other.meet("b");
  phone.days.meet("c");
  expect(met(other).map(([id]) => id)).toEqual(["a", "b", "c"]);
  const offer = { day: phone.days.today(), lines: ["a", "b", "c"], until: "c" };
  phone.days.keepOffer({ ...offer, passed: ["a"] });
  other.keepOffer({ day: other.today(), lines: ["b", "c"], until: "b", passed: ["b"] });
  for (const days of [other, phone.days])
    expect(days.offer()).toEqual({ ...offer, passed: ["a", "b"] });
});

test.each(["", "[]", "{", '{"last":"soon","lines":[]}', '{"last":"2026-01-05","lines":[["x",1]]}'])(
  "a broken record counts as none: %s",
  (text) => {
    const phone = device();
    phone.kept.set(metDaysKey, text);
    phone.restart();
    expect([phone.days.read().size, phone.days.daysAway()]).toEqual([0, undefined]);
    phone.days.meet("a");
    expect(met(phone.days)).toEqual([["a", 1, "2026-01-05"]]);
  },
);

test("a damaged note of what came back loses only itself, and not the days", () => {
  const phone = device();
  phone.days.meet("a");
  const record = JSON.parse(phone.kept.get(metDaysKey) ?? "{}");
  phone.kept.set(metDaysKey, JSON.stringify({ ...record, offer: { day: "soon", lines: 7 } }));
  phone.restart();
  expect(phone.days.offer()).toBeUndefined();
  expect(met(phone.days)).toEqual([["a", 1, "2026-01-05"]]);
});

test("the note of an older version, which knew no passed lines, still counts", () => {
  const phone = device();
  phone.days.meet("a");
  const record = JSON.parse(phone.kept.get(metDaysKey) ?? "{}");
  const offer = { day: "2026-01-05", lines: ["a"], again: [] };
  phone.kept.set(metDaysKey, JSON.stringify({ ...record, offer, missed: 7 }));
  phone.restart();
  expect(phone.days.offer()).toEqual({ day: "2026-01-05", lines: ["a"], passed: [] });
  expect(phone.days.missed().size).toBe(0);
});

test("a blocked or full storage keeps the days until the app reloads", () => {
  for (const storage of [blocked, () => ({ getItem: () => null, setItem: blocked })]) {
    const days = createMetDaysStore(storage, { now: () => new Date(2026, 0, 5, 9) });
    days.meet("a");
    days.meet("b");
    expect(met(days).map(([id]) => id)).toEqual(["a", "b"]);
  }
});

function blocked(): never {
  throw new Error("blocked");
}

function met(days: MetDaysStore): readonly (readonly [id: string, days: number, last: string])[] {
  return [...days.read()].map(([id, line]) => [id, line.days, line.last]);
}

function device(start: string | Date = new Date(2026, 0, 5, 9)) {
  const kept = new Map<string, string>();
  const storage = {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
  };
  let time = new Date(start);
  const open = () => createMetDaysStore(() => storage, { now: () => time });
  let days = open();
  return {
    kept,
    anotherTab: open,
    get days() {
      return days;
    },
    restart() {
      days = open();
    },
    at(next: string | Date) {
      time = new Date(next);
    },
  };
}
