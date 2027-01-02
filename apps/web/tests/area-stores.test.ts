import { isConfirmed } from "@streetthai/progress";
import { expect, test } from "vitest";
import { politeWordKey } from "../src/db/learner-voice-store.ts";
import { lineChecksKey } from "../src/features/daily-talk/kept-lines.ts";
import { talksDoneKey } from "../src/features/daily-talk/talks-done.ts";
import { metDaysKey } from "../src/features/old-lines/met-days.ts";
import { placesKey } from "../src/features/topics/places.ts";
import { act, Device, today, walkBesideOlderVersions, walkTwoAreas } from "./area-walks.ts";
import { ProgressServer } from "./progress-server.ts";

const retired = "no-ice";
const current = "less-ice";

test("two devices with the real stores end alike, and lose nothing that one of them learned", () => {
  expect(() => walkTwoAreas(70)).not.toThrow();
});

test("the country and the work of the Learner never leave the device, and stay there", () => {
  const device = new Device("phone");
  const server = new ProgressServer();
  const { metDays } = device.app();
  for (const id of ["hello", "from-canada", "im-a-nurse", "work-online"]) metDays.meet(id);
  metDays.miss("from-canada", true);
  metDays.keepOffer({ day: today, lines: ["from-canada", "hello"], passed: ["im-a-nurse"] });

  device.exchange(server);

  const asked = server.asked.join();
  for (const id of ["from-canada", "im-a-nurse", "work-online"]) expect(asked).not.toContain(id);
  expect(asked).toContain("line");
  const after = device.app().metDays;
  expect([...after.read().keys()]).toEqual(["hello", "from-canada", "im-a-nurse", "work-online"]);
  expect([...after.missed()]).toEqual(["from-canada"]);
  expect(after.offer()).toMatchObject({ lines: ["from-canada", "hello"], passed: ["im-a-nurse"] });
});

test("a job that is an ordinary phrase travels once it was heard on its own page", () => {
  const device = new Device("phone");
  const server = new ProgressServer();
  device.app().places.open({ id: "work-online" });
  device.app().places.meet({ id: "work-online" });

  device.exchange(server);

  expect(server.account.entries.has("line:work-online")).toBe(true);
});

test("a store that the browser has lost comes back, and removes nothing", () => {
  const device = new Device("phone");
  const server = new ProgressServer();
  act(device, "open", "hello");
  act(device, "meet", "hello");
  act(device, "miss", "hello");
  device.exchange(server);
  const before = device.view();
  device.local.delete(placesKey);
  device.local.delete(metDaysKey);

  device.exchange(server);

  expect(device.view()).toEqual(before);
});

test("an old phrase that was remembered on one device is no longer missed on the other", () => {
  const [phone, laptop] = [new Device("phone"), new Device("laptop")];
  const server = new ProgressServer();
  for (const what of ["open", "meet", "miss"]) act(phone, what, "hello");
  phone.exchange(server);
  laptop.exchange(server);
  expect(laptop.view().missed).toEqual(["hello"]);

  act(laptop, "remember", "hello");
  laptop.exchange(server);
  phone.exchange(server);

  expect([phone.view().missed, laptop.view().missed]).toEqual([[], []]);
});

test("a polite word from the account waits for the database, as one that was just chosen", () => {
  const [phone, laptop] = [new Device("phone"), new Device("laptop")];
  const server = new ProgressServer();
  act(phone, "ka", "");
  phone.exchange(server);
  laptop.exchange(server);

  expect(laptop.local.get(politeWordKey)).toBe("ka*");
});

test("what is tapped while a request is on its way is kept and sent next", () => {
  const device = new Device("phone");
  const server = new ProgressServer();
  act(device, "open", "hello");

  device.exchange(server, () => {
    act(device, "meet", "hello");
    act(device, "open", "thank-you");
  });

  expect(device.view()).toMatchObject({ recent: ["hello", "thank-you"], unheard: ["thank-you"] });
  expect(isConfirmed(device.record)).toBe(false);
  device.exchange(server);
  expect(server.account.entries.get("phrase:hello")).toMatchObject({ isHeard: true });
  expect(isConfirmed(device.record)).toBe(true);
});

test("days on two devices are counted together, and those from before the record once", () => {
  const [phone, laptop] = [new Device("phone"), new Device("laptop")];
  const server = new ProgressServer();
  for (const day of [1, 2, 3]) {
    act(phone, "meet", "hello");
    if (day < 3) phone.sleep();
  }
  phone.exchange(server);
  for (const _ of [1, 2, 3]) laptop.sleep();
  act(laptop, "meet", "hello");
  laptop.exchange(server);
  phone.sleep();
  phone.exchange(server);

  expect(phone.app().metDays.read().get("hello")).toEqual({ days: 4, last: "2026-12-28" });
  expect(laptop.app().metDays.read().get("hello")).toEqual({ days: 4, last: "2026-12-28" });
});

test("a retired id counts for the phrase that took its place, and stays as it was kept", () => {
  const device = new Device("phone");
  const server = new ProgressServer();
  device.local.set(placesKey, JSON.stringify({ opened: [retired], recent: [retired] }));

  device.exchange(server);

  expect(server.account.entries.has(`phrase:${current}`)).toBe(true);
  expect(device.app().places.read().opened).toEqual([retired]);
});

test("a missed answer comes back on the other device, until it was understood on one of them", () => {
  const [phone, laptop] = [new Device("phone"), new Device("laptop")];
  const server = new ProgressServer();
  act(phone, "mishear", "hello");
  phone.exchange(server);
  laptop.exchange(server);
  expect(laptop.app().answers.read()).toEqual([["hello", "At 9:30, please."]]);

  act(laptop, "understand", "hello");
  laptop.exchange(server);
  phone.exchange(server);

  expect([phone.view().answers, laptop.view().answers]).toEqual([[], []]);
});

test("a missed answer with a name that is too long for the account stays, and stops nothing", () => {
  const device = new Device("phone");
  const server = new ProgressServer();
  const long = "a".repeat(100);
  device.app().answers.record("hello", long, false);

  device.exchange(server);

  expect(isConfirmed(device.record)).toBe(true);
  expect(device.app().answers.read()).toEqual([["hello", long]]);
});

test("a line that was checked on the phone stands on the laptop where it stands on the phone", () => {
  const [phone, laptop] = [new Device("phone"), new Device("laptop")];
  const server = new ProgressServer();
  phone.app().lines.record("eaten-yet#2", "passed");
  phone.sleep();
  phone.app().lines.record("eaten-yet#2", "passed");
  phone.app().talks.finishEvening(1);
  phone.app().talks.finishTalk("out-to-eat");

  phone.exchange(server);
  laptop.sleep();
  laptop.exchange(server);

  expect(laptop.app().lines.read().knownLine("eaten-yet#2")).toEqual({
    steps: 1,
    isDue: false,
    isNew: false,
    isChecked: true,
  });
  expect(laptop.app().talks.nextEvening()).toBe(2);
  expect(laptop.app().talks.talksHeld()).toEqual(new Set(["out-to-eat"]));
});

test("a phrase that the laptop knows from before does not fall when the phone checks it as a new line", () => {
  const [phone, laptop] = [new Device("phone"), new Device("laptop")];
  const server = new ProgressServer();
  for (const night of [1, 2, 3, 4]) {
    act(laptop, "meet", "hello");
    if (night < 4) laptop.sleep();
    phone.sleep();
  }
  expect(laptop.app().lines.read().knownLine("hello").steps).toBe(2);
  act(phone, "pass", "hello");

  phone.exchange(server);
  laptop.exchange(server);
  while (laptop.today <= phone.today) laptop.sleep();
  act(laptop, "meet", "hello");

  expect(laptop.app().lines.read().knownLine("hello").steps).toBe(2);
  laptop.exchange(server);
  phone.exchange(server);
  expect(phone.app().lines.read().knownLine("hello").steps).toBe(2);
});

test.each(["on the first day", "on the second day"])(
  "a phrase that the phone knows from before does not fall when a new laptop meets it too, and they exchange %s",
  (moment) => {
    const [phone, laptop] = [new Device("phone"), new Device("laptop")];
    const server = new ProgressServer();
    for (let night = 0; night < 4; night += 1) {
      act(phone, "meet", "hello");
      for (const device of [phone, laptop]) device.sleep();
    }
    for (const day of ["on the first day", "on the second day"]) {
      act(laptop, "meet", "hello");
      act(laptop, "pass", "hello");
      if (day === moment) for (const device of [phone, laptop]) device.exchange(server);
      for (const device of [phone, laptop]) device.sleep();
    }

    for (const device of [phone, laptop, phone]) device.exchange(server);

    for (const device of [phone, laptop])
      expect(device.app().lines.read().knownLine("hello").steps).toBe(2);
  },
);

test.each([
  ["meets and checks it", ["meet", "pass"], []],
  ["checks and meets it", ["pass", "meet"], []],
  ["checks it", ["pass"], ["meet"]],
])(
  "a phrase that one device met yesterday is new where another one %s today",
  (_, onLaptop, onPhone) => {
    const [phone, laptop] = [new Device("phone"), new Device("laptop")];
    const server = new ProgressServer();
    act(phone, "meet", "hello");
    for (const device of [phone, laptop]) device.sleep();
    phone.exchange(server);
    for (const what of onPhone) act(phone, what, "hello");
    for (const what of onLaptop) act(laptop, what, "hello");

    for (const device of [phone, laptop, phone, laptop]) device.exchange(server);

    for (const device of [phone, laptop])
      expect(device.app().lines.read().knownLine("hello")).toEqual({
        steps: 0,
        isDue: false,
        isNew: false,
        isChecked: true,
      });
    expect(phone.view()).toEqual(laptop.view());
  },
);

test("a check under a clock that runs ahead reaches the other device, and counts once its day has come", () => {
  const [phone, laptop] = [new Device("phone"), new Device("laptop")];
  const server = new ProgressServer();
  server.ownToday = today;
  for (let night = 0; night < 3; night += 1) phone.sleep();
  act(phone, "pass", "hello");
  phone.exchange(server);

  laptop.exchange(server);
  expect(laptop.checks()).toEqual(phone.checks());
  expect(laptop.app().lines.read().knownLine("hello").isNew).toBe(true);

  while (laptop.today <= phone.today) laptop.sleep();
  expect(laptop.app().lines.read().due()).toEqual(["hello"]);
});

test("checks of the country and the work of the Learner stay on the device, and those of every other line travel", () => {
  const device = new Device("phone");
  const server = new ProgressServer();
  const aboutThem = ["from-canada", "from-canada#2", "im-a-nurse", "im-a-nurse#2", "work-online"];
  const others = ["from-uk", "from-uk#2", "where-off-to", "where-off-to#2"];
  for (const id of [...aboutThem, ...others]) device.app().lines.record(id, "passed");

  device.exchange(server);

  expect([...server.account.entries.keys()]).toEqual(others.map((id) => `checks:${id}`));
  const asked = server.asked.join();
  for (const id of aboutThem) expect(asked).not.toContain(id);
  for (const id of aboutThem) expect(device.app().lines.read().knownLine(id).isNew).toBe(false);

  act(device, "meet", "work-online");
  device.exchange(server);
  expect(server.account.entries.has("checks:work-online")).toBe(true);
});

test("the account does not hear that somebody had said the country of the example about themselves", () => {
  const device = new Device("phone");
  const server = new ProgressServer();
  for (const night of [1, 2, 3]) {
    device.app().metDays.meet("from-uk");
    if (night < 3) device.sleep();
  }
  device.sleep();
  act(device, "pass", "from-uk");

  device.exchange(server);

  expect(server.account.entries.get("checks:from-uk")).toMatchObject({
    before: [],
    passed: [device.today],
  });
  expect(device.app().lines.read().knownLine("from-uk").steps).toBe(1);
});

test("checks and Evenings that the browser has lost come back, and nothing is removed by that", () => {
  const device = new Device("phone");
  const server = new ProgressServer();
  for (const what of ["pass", "finish the evening", "finish a talk"]) act(device, what, "hello");
  device.exchange(server);
  const before = device.view();
  device.local.delete(lineChecksKey);
  device.local.delete(talksDoneKey);

  device.exchange(server);

  expect(device.view()).toEqual(before);
});

test("a check that is made while a request is on its way is kept and sent next", () => {
  const device = new Device("phone");
  const server = new ProgressServer();
  act(device, "pass", "hello");

  device.exchange(server, () => {
    act(device, "fail", "hello");
    act(device, "finish the evening", "");
  });

  expect(isConfirmed(device.record)).toBe(false);
  device.exchange(server);
  expect(server.account.entries.get("checks:hello")).toMatchObject({
    passed: [today],
    failed: [today],
  });
  expect(server.account.entries.has("mark:evening:1")).toBe(true);
  expect(isConfirmed(device.record)).toBe(true);
});

test("a check under a clock that ran slow for a day takes no other check away", () => {
  const device = new Device("phone");
  const server = new ProgressServer();
  act(device, "pass", "hello");
  device.exchange(server);
  const slow = new Device("phone");
  for (const [key, value] of device.local) slow.local.set(key, value);
  slow.setClockBack(20);
  act(slow, "be unsure", "hello");
  slow.exchange(server);

  device.exchange(server);

  expect(slow.checks()).toEqual([`hello passed ${today}`, "hello unsure 2026-12-05"]);
  expect(device.checks()).toEqual(slow.checks());
});

test("an app from before the checks in another tab, and a server that was taken back, lose no check", () => {
  expect(() => walkBesideOlderVersions(70)).not.toThrow();
});

test("an older app on the other device keeps the checks that it cannot read, and hands nothing of them back", () => {
  const [phone, laptop] = [new Device("phone"), new Device("laptop")];
  const server = new ProgressServer();
  act(phone, "pass", "hello");
  phone.exchange(server);
  laptop.exchangeInTabFromBeforeChecks(server);
  act(laptop, "meet", "sorry");
  laptop.exchangeInTabFromBeforeChecks(server);
  expect(laptop.checks()).toEqual([]);

  laptop.exchange(server);

  expect(laptop.checks()).toEqual([`hello passed ${today}`]);
  expect(server.account.entries.has("phrase:sorry")).toBe(true);
});
