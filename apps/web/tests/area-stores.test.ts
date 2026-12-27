import { isConfirmed } from "@streetthai/progress";
import { expect, test } from "vitest";
import { politeWordKey } from "../src/db/learner-voice-store.ts";
import { metDaysKey } from "../src/features/old-lines/met-days.ts";
import { placesKey } from "../src/features/topics/places.ts";
import { act, Device, today, walkTwoAreas } from "./area-walks.ts";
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
