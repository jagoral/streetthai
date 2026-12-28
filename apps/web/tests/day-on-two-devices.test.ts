import { expect, test } from "vitest";
import { doneDay } from "../src/features/old-lines/day-done.ts";
import { chooseDay, type EndOfDaySource } from "../src/features/old-lines/end-of-day.ts";
import { Device } from "./area-walks.ts";
import { course, oldPhrasesCatalog as content } from "./old-phrases-library.ts";
import { ProgressServer } from "./progress-server.ts";

const [breakfast, snack] = [course.slice(0, 5), course.slice(5, 10)];
const taxi = ["use-meter", "turn-left-here", "stop-here"];

/** The names of the two devices, in both orders, because the smaller one decides when nothing else does. */
const names = [
  ["a", "b"],
  ["b", "a"],
] as const;

test.each(names)("an end that moved stays, and the day stays done, on %s and %s", (one, other) => {
  const server = new ProgressServer();
  const { phone, laptop } = secondDay(one, other, server);
  openLearn(phone);
  phone.exchange(server);
  repeatOld(phone);
  start(phone, "use-meter");
  openLearn(phone);
  expect(untilOf(phone)).toBe("stop-here");
  phone.exchange(server);
  expect(untilOf(phone)).toBe("stop-here");
  meet(phone, ...taxi);
  expectDoneOnBoth(phone, laptop, server);
});

test.each(names)(
  "a day that was moved and done without a signal stays done after the laptop %s chose one too, beside %s",
  (one, other) => {
    const server = new ProgressServer();
    const { phone, laptop } = secondDay(one, other, server);
    openLearn(phone);
    repeatOld(phone);
    start(phone, "use-meter");
    openLearn(phone);
    meet(phone, ...taxi);
    openLearn(laptop);
    laptop.exchange(server);
    expect(untilOf(laptop)).toBe("pay-cash");
    expectDoneOnBoth(phone, laptop, server);
  },
);

test.each(names)("an empty day of %s takes no old phrases from %s", (one, other) => {
  const server = new ProgressServer();
  const phone = new Device(one);
  const laptop = new Device(other);
  meet(phone, ...breakfast);
  for (const device of [phone, laptop]) device.sleep();
  openLearn(phone);
  repeatOld(phone);
  meet(phone, ...snack);
  openLearn(laptop);
  expect(laptop.app().metDays.offer()?.lines).toEqual([]);
  laptop.exchange(server);
  expectDoneOnBoth(phone, laptop, server);
  expect(phone.app().metDays.offer()?.lines).toEqual(breakfast);
});

/** The phone has learned the first Scene yesterday, and the laptop knows it. */
function secondDay(one: string, other: string, server: ProgressServer) {
  const phone = new Device(one);
  const laptop = new Device(other);
  meet(phone, ...breakfast);
  phone.exchange(server);
  laptop.exchange(server);
  for (const device of [phone, laptop]) device.sleep();
  return { phone, laptop };
}

function expectDoneOnBoth(phone: Device, laptop: Device, server: ProgressServer) {
  openLearn(phone);
  expect(isDone(phone)).toBe(true);
  for (const device of [phone, laptop, phone, laptop]) {
    device.exchange(server);
    openLearn(device);
    expect(isDone(device)).toBe(true);
  }
  expect(phone.view().offer).toEqual(laptop.view().offer);
}

function sourceOf(device: Device): EndOfDaySource {
  const { metDays, places } = device.app();
  return { content, metDays, places: places.read(), hasPaidAccess: false };
}

function openLearn(device: Device) {
  chooseDay(sourceOf(device));
}

function isDone(device: Device) {
  return doneDay(sourceOf(device)) !== undefined;
}

function untilOf(device: Device) {
  return device.app().metDays.offer()?.until;
}

function meet(device: Device, ...ids: readonly string[]) {
  const { places } = device.app();
  for (const id of ids) {
    places.open({ id });
    places.meet({ id });
  }
}

function start(device: Device, id: string) {
  const { places } = device.app();
  places.open({ id });
  places.start({ id });
}

function repeatOld(device: Device) {
  const { metDays } = device.app();
  for (const id of metDays.offer()?.lines ?? []) metDays.repeat(id);
}
