import { expect, test } from "vitest";
import { lineChecksKey } from "../src/features/daily-talk/kept-lines.ts";
import { createLineMemory } from "../src/features/daily-talk/line-memory.ts";
import { createMetDaysStore, metDaysKey } from "../src/features/old-lines/met-days.ts";
import { mapStorage } from "./map-storage.ts";

class Phone {
  readonly local = new Map<string, string>();
  day = 4;
  isFull = false;

  start() {
    const storage = mapStorage(this.local);
    const openStorage = () => ({
      ...storage,
      setItem: (key: string, value: string) => {
        if (this.isFull) throw new DOMException("no room", "QuotaExceededError");
        storage.setItem(key, value);
      },
    });
    const now = () => new Date(2027, 0, this.day, 19);
    return createLineMemory(openStorage, createMetDaysStore(openStorage, { now }));
  }

  met(lines: Readonly<Record<string, readonly [days: number, last: string]>>) {
    const last = Object.values(lines)
      .map(([, day]) => day)
      .toSorted()
      .at(-1);
    const kept = Object.entries(lines).map(([id, [days, day]]) => [id, { days, last: day }]);
    this.local.set(metDaysKey, JSON.stringify({ last, lines: kept }));
  }
}

const never = { steps: 0, isDue: false, isNew: true, isChecked: false };

test("a line that was new on Monday is asked on Tuesday, on Friday and eight days later", () => {
  const phone = new Phone();
  const lines = phone.start();
  expect(lines.read().knownLine("eaten-yet")).toEqual(never);

  lines.record("eaten-yet", "passed");
  expect(lines.read().knownLine("eaten-yet")).toEqual({
    steps: 0,
    isDue: false,
    isNew: false,
    isChecked: true,
  });
  phone.day = 5;
  expect(lines.read().knownLine("eaten-yet")).toEqual({
    steps: 0,
    isDue: true,
    isNew: false,
    isChecked: true,
  });
  lines.record("eaten-yet", "passed");
  phone.day = 8;
  expect(lines.read().knownLine("eaten-yet")).toEqual({
    steps: 1,
    isDue: true,
    isNew: false,
    isChecked: true,
  });
  lines.record("eaten-yet", "passed");

  phone.day = 15;
  expect(lines.read().due()).toEqual([]);
  phone.day = 16;
  expect(lines.read().due()).toEqual(["eaten-yet"]);
  expect(phone.start().read().knownLine("eaten-yet").steps).toBe(2);
});

test("a line that could not be said aloud waits for the next visit, which can be today", () => {
  const phone = new Phone();
  const lines = phone.start();
  lines.record("hello", "unsaid");
  lines.record("sorry", "unsaid");
  lines.record("sorry", "passed");

  const today = phone.start().read();
  expect(today.knownLine("hello")).toEqual({
    steps: 0,
    isDue: true,
    isNew: false,
    isChecked: true,
  });
  expect(today.due()).toEqual(["hello"]);

  phone.day = 5;
  lines.record("hello", "passed");
  lines.record("sorry", "unsaid");
  expect(lines.read().knownLine("hello")).toEqual({
    steps: 1,
    isDue: false,
    isNew: false,
    isChecked: true,
  });
  expect(lines.read().knownLine("sorry")).toEqual({
    steps: 0,
    isDue: true,
    isNew: false,
    isChecked: true,
  });
});

test("what was read does not change with the next check", () => {
  const phone = new Phone();
  const lines = phone.start();
  lines.record("hello", "passed");
  phone.day = 5;
  const before = lines.read();

  lines.record("hello", "passed");

  expect(before.knownLine("hello")).toEqual({
    steps: 0,
    isDue: true,
    isNew: false,
    isChecked: true,
  });
  expect(before.due()).toEqual(["hello"]);
  expect(lines.read().due()).toEqual([]);
});

test("nobody starts at zero: a phrase counts by the days on which it was met", () => {
  const phone = new Phone();
  phone.met({
    "nice-to-meet-you": [1, "2027-01-03"],
    hello: [2, "2027-01-02"],
    "how-much": [3, "2027-01-01"],
    "thank-you": [4, "2026-12-26"],
    sorry: [30, "2027-01-03"],
  });
  const kept = phone.local.get(metDaysKey);
  const known = phone.start().read();

  expect(known.knownLine("nice-to-meet-you")).toEqual(never);
  expect(known.knownLine("hello")).toEqual({
    steps: 1,
    isDue: false,
    isNew: false,
    isChecked: false,
  });
  expect(known.knownLine("how-much")).toEqual({
    steps: 1,
    isDue: true,
    isNew: false,
    isChecked: false,
  });
  expect(known.knownLine("thank-you")).toEqual({
    steps: 2,
    isDue: true,
    isNew: false,
    isChecked: false,
  });
  expect(known.knownLine("sorry")).toEqual({
    steps: 2,
    isDue: false,
    isNew: false,
    isChecked: false,
  });
  expect(known.due()).toEqual(["thank-you", "how-much"]);
  expect(phone.local.get(metDaysKey)).toBe(kept);
  expect(phone.local.has(lineChecksKey)).toBe(false);
});

test("its first check goes on from there, and later days on which it is met change nothing", () => {
  const phone = new Phone();
  phone.met({ hello: [4, "2026-12-27"] });
  phone.start().record("hello", "passed");
  phone.met({ hello: [5, "2027-01-04"] });
  expect(phone.start().read().knownLine("hello")).toEqual({
    steps: 3,
    isDue: false,
    isNew: false,
    isChecked: true,
  });

  phone.day = 24;
  phone.met({ hello: [9, "2027-01-24"] });
  expect(phone.start().read().due()).toEqual([]);
  phone.day = 25;
  expect(phone.start().read().due()).toEqual(["hello"]);
});

test("a phrase that is opened again on the day of its first check, and later, keeps its step and its day", () => {
  const phone = new Phone();
  phone.met({ hello: [1, "2027-01-03"] });
  phone.start().record("hello", "passed");

  phone.met({ hello: [2, "2027-01-04"] });
  expect(phone.start().read().knownLine("hello").steps).toBe(0);
  phone.day = 5;
  for (const days of [2, 3]) {
    phone.met({ hello: [days, `2027-01-0${days + 2}`] });
    expect(phone.start().read().knownLine("hello")).toEqual({
      steps: 0,
      isDue: true,
      isNew: false,
      isChecked: true,
    });
  }
});

test("a phrase that was met last under a clock that ran ahead is still known", () => {
  const phone = new Phone();
  phone.met({ hello: [4, "2031-01-01"] });
  expect(phone.start().read().knownLine("hello").isNew).toBe(false);

  phone.start().record("hello", "passed");
  expect(phone.start().read().knownLine("hello").steps).toBe(2);
});

test("the line that was learned yesterday comes before all phrases that were only met", () => {
  const phone = new Phone();
  const old = Array.from({ length: 30 }, (_, index) => `old-${index}`);
  phone.met(Object.fromEntries(old.map((id) => [id, [2, "2026-12-01"] as const])));
  phone.start().record("eaten-yet", "unsure");
  phone.day = 5;

  const due = phone.start().read().due();

  expect(due[0]).toBe("eaten-yet");
  expect(due).toHaveLength(31);
});

test("after seven days away the strongest lines come first, all through the visit", () => {
  const phone = new Phone();
  const lines = phone.start();
  for (const day of [4, 5, 8]) {
    phone.day = day;
    lines.record("strong", "passed");
  }
  lines.record("weak", "passed");
  phone.day = 14;
  lines.record("other", "passed");

  phone.day = 20;
  expect(lines.read().due()).toEqual(["weak", "other", "strong"]);
  phone.day = 21;
  expect(lines.read().due()).toEqual(["strong", "weak", "other"]);
  lines.record("other", "passed");
  expect(lines.read().due()).toEqual(["strong", "weak"]);
});

test("somebody who met a phrase yesterday was not away, also when no line was checked for weeks", () => {
  const phone = new Phone();
  const lines = phone.start();
  for (const day of [4, 5, 8]) {
    phone.day = day;
    lines.record("strong", "passed");
  }
  lines.record("weak", "passed");
  phone.day = 28;
  expect(lines.read().due()).toEqual(["strong", "weak"]);

  phone.met({ bye: [1, "2027-01-27"] });
  expect(lines.read().due()).toEqual(["weak", "strong"]);
});

test("a phrase that took the place of another one goes on where that one stood", () => {
  const phone = new Phone();
  phone.met({ "no-ice": [4, "2026-12-27"] });
  const lines = phone.start();

  expect(lines.read().knownLine("less-ice").steps).toBe(2);
  expect(lines.read().due()).toEqual(["less-ice"]);
  lines.record("no-ice", "passed");
  expect(lines.read().knownLine("less-ice").steps).toBe(3);

  lines.record("no-ice#2", "passed");
  expect(lines.read().knownLine("less-ice#2").isNew).toBe(false);
  expect(lines.read().knownLine("less-ice#3").isNew).toBe(true);
});

test("two tabs take no check from each other", () => {
  const phone = new Phone();
  const [one, other] = [phone.start(), phone.start()];
  one.read();
  other.record("hello", "passed");
  one.record("sorry", "passed");
  one.record("hello", "failed");

  expect(phone.start().read().knownLine("sorry").isNew).toBe(false);
  phone.day = 5;
  expect(other.read().due()).toEqual(["hello", "sorry"]);
});

test("a check that the browser refuses to keep lasts, and is written with the next one", () => {
  const phone = new Phone();
  const [one, other] = [phone.start(), phone.start()];
  phone.isFull = true;
  one.record("hello", "passed");
  expect(one.read().knownLine("hello").isNew).toBe(false);
  expect(other.read().knownLine("hello").isNew).toBe(true);

  phone.isFull = false;
  other.record("thank-you", "passed");
  one.record("sorry", "passed");

  phone.day = 5;
  expect(phone.start().read().due()).toEqual(["hello", "sorry", "thank-you"]);
});

test("one line that cannot be read takes no other one away", () => {
  const phone = new Phone();
  phone.start().record("hello", "passed");
  const [hello] = JSON.parse(phone.local.get(lineChecksKey) ?? "[]");
  phone.local.set(lineChecksKey, JSON.stringify([["broken", { passed: "x" }], "nothing", hello]));

  expect(phone.start().read().knownLine("hello").isNew).toBe(false);
  expect(phone.start().read().knownLine("broken")).toEqual(never);
  phone.local.set(lineChecksKey, "{");
  expect(phone.start().read().due()).toEqual([]);
});

test("a check that is written a day late counts for its own day, and a second time changes nothing", () => {
  const phone = new Phone();
  const onTime = new Phone();
  onTime.start().record("eaten-yet", "passed");
  onTime.day = 5;
  phone.day = 5;
  const lines = phone.start();
  for (const _ of ["once", "twice"]) lines.record("eaten-yet", "passed", "2027-01-04");
  expect(lines.read().knownLine("eaten-yet")).toEqual(onTime.start().read().knownLine("eaten-yet"));
  expect(phone.local).toEqual(onTime.local);
});
