import { expect, test } from "vitest";
import { doneDay, endOfDay } from "../src/features/old-lines/day-done.ts";
import { createMetDaysStore } from "../src/features/old-lines/met-days.ts";
import { offerFrom, offerToday } from "../src/features/old-lines/offer.ts";
import { oldLines } from "../src/features/old-lines/old-lines.ts";
import { nextOnHome } from "../src/features/topics/next-phrase.ts";
import { createPlaceStore } from "../src/features/topics/places.ts";
import { course, oldPhrasesCatalog as content } from "./old-phrases-library.ts";

const [breakfast, snack] = [course.slice(0, 5), course.slice(5, 10)];

test("a day is done after its old phrases and its Scene, and what follows has a name", () => {
  const phone = secondDay();
  phone.hearOld();
  phone.meet(...snack);
  expect(phone.done()).toMatchObject({
    topic: { id: "first-days" },
    scene: { id: "snack" },
    next: { id: course[10], name: "The Scene way" },
  });
});

test("the first day is never done, however much was learned", () => {
  const phone = device();
  phone.open();
  phone.meet(...breakfast);
  phone.open();
  expect(phone.done()).toBeUndefined();
});

test("a part of a day is not a day: neither the old phrases alone, nor the Scene without its last one, nor the Scene alone", () => {
  const phone = secondDay();
  phone.hearOld();
  expect(phone.done()).toBeUndefined();
  phone.meet(...snack.slice(0, -1));
  expect(phone.done()).toBeUndefined();

  const other = secondDay();
  other.meet(...snack);
  expect(other.done()).toBeUndefined();
  other.leaveOld();
  expect(other.done()).toBeDefined();
});

test("the last phrase of the Scene alone does not end the day while others of it are new", () => {
  const phone = secondDay();
  phone.hearOld();
  phone.meet(...snack.slice(0, 2), ...snack.slice(-1));
  expect(phone.done()).toBeUndefined();
});

test("it is still done after a reload on the same evening, until the Learner opens what follows", () => {
  const phone = doneToday();
  phone.at(22);
  phone.reload();
  expect(phone.done()).toBeDefined();
  phone.openPage(course[10] ?? "");
  expect(phone.done()).toBeUndefined();
});

test("a phrase that was heard on Home of a desktop is gone on to as well", () => {
  const phone = doneToday();
  phone.meet(course[10] ?? "");
  expect(phone.done()).toBeUndefined();
});

test("phrases that another device has left behind today do not disturb it", () => {
  const phone = secondDay();
  phone.meet(...snack);
  phone.leaveOld("where-toilet");
  expect(phone.done()).toBeDefined();
});

test("a phrase from elsewhere does not undo it", () => {
  const phone = doneToday();
  phone.meet("stop-here");
  expect(phone.done()).toBeDefined();
});

test("it is done until midnight and not after it, also with a phone that was closed overnight", () => {
  const phone = doneToday();
  phone.at(23, 59);
  expect(phone.done()).toBeDefined();
  phone.at(24, 0);
  expect(phone.done()).toBeUndefined();
  phone.at(24 + 8);
  phone.reload();
  phone.open();
  expect(phone.done()).toBeUndefined();
});

test("a day begun before midnight and finished after it belongs to the new day, which has its own old phrases", () => {
  const phone = secondDay();
  phone.hearOld();
  phone.meet(...snack.slice(0, 3));
  phone.at(24, 10);
  phone.meet(...snack.slice(3));
  expect(phone.done()).toBeUndefined();
});

test("a flight west, where it is the day before again, keeps the day done", () => {
  const phone = doneToday();
  phone.at(-2);
  phone.reload();
  phone.open();
  expect(phone.done()).toBeDefined();
});

test("a flight east on the same day keeps it done, and over midnight a new day begins", () => {
  const phone = doneToday();
  phone.at(21);
  expect(phone.done()).toBeDefined();
  phone.at(26);
  phone.open();
  expect(phone.done()).toBeUndefined();
});

test("where nothing new follows, the day does not end so, because nothing waits until tomorrow", () => {
  const phone = device();
  phone.open();
  phone.meet(...course, "use-meter", "turn-left-here");
  phone.at(24 + 9);
  phone.open();
  phone.leaveOld();
  phone.meet("stop-here");
  expect(phone.done()).toBeUndefined();
});

test("with few old phrases the last new one ends the day, before it is heard and after it", () => {
  const phone = shortDay();
  phone.leaveOld();
  const until = breakfast.at(-1);
  expect(phone.end()).toEqual({ until, left: 0 });
  phone.meet(...breakfast.slice(3));
  expect(phone.end()).toEqual({ until, left: 0 });
  expect(phone.done()).toMatchObject({ scene: { id: "breakfast" } });
  phone.openPage(snack[0] ?? "");
  expect(phone.end()).toBeUndefined();
});

test("with more of them they end the day, and it says how many are left", () => {
  const phone = secondDay();
  phone.leaveOld();
  expect(phone.end()).toMatchObject({ left: 0 });
  const longer = device();
  longer.open();
  longer.meet(...breakfast, ...snack.slice(0, 1));
  longer.at(24 + 9);
  longer.open();
  expect(longer.end()).toEqual({ until: snack.at(-1), left: 2 });
});

test("the last new phrase ends nothing on the first day, and nothing where no new one follows", () => {
  const phone = device();
  phone.open();
  phone.meet(...breakfast.slice(0, 4));
  expect(phone.end()).toBeUndefined();
  const last = device();
  last.open();
  last.meet(...course, "use-meter", "turn-left-here");
  last.at(24 + 9);
  last.open();
  expect(last.end()).toMatchObject({ left: 2 });
  last.leaveOld();
  expect(last.end()).toBeUndefined();
});

/** A phone on the second day of somebody who learned only three phrases on the first one. */
function shortDay() {
  const phone = device();
  phone.open();
  phone.meet(...breakfast.slice(0, 3));
  phone.at(24 + 9);
  phone.open();
  return phone;
}

/** A phone on whose second day Home has just opened. The first Scene was learned the day before. */
function secondDay() {
  const phone = device();
  phone.open();
  phone.meet(...breakfast);
  phone.at(24 + 9);
  phone.startOver();
  phone.open();
  return phone;
}

function doneToday() {
  const phone = secondDay();
  phone.hearOld();
  phone.meet(...snack);
  return phone;
}

function device() {
  const kept = new Map<string, string>();
  const storage = {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
  };
  let first = 5;
  let time = new Date(2026, 0, first, 9);
  const create = () => {
    const metDays = createMetDaysStore(() => storage, { now: () => time });
    return { metDays, places: createPlaceStore(() => storage, metDays) };
  };
  let { metDays, places } = create();
  const passed = (ids: readonly string[]) => {
    const offer = metDays.offer();
    if (offer !== undefined) metDays.keepOffer({ ...offer, passed: ids });
  };
  return {
    /** The clock of the phone shows this hour, counted from the start of its day. */
    at(hour: number, minute = 0) {
      time = new Date(2026, 0, first, hour, minute);
    },
    /** Counts the hours from the day of now on. */
    startOver() {
      first = time.getDate();
    },
    reload() {
      ({ metDays, places } = create());
    },
    /** What Home does when it opens: it chooses the old phrases of a new day. */
    open() {
      if (offerToday(metDays) !== undefined) return;
      const { due } = oldLines({ content, metDays, places: places.read(), hasPaidAccess: false });
      const offer = offerFrom(due, metDays.missed(), metDays.today());
      const until = nextOnHome(content.topics, places.read(), false)?.scene.phrases.at(-1)?.id;
      if (offer.lines.length > 0) metDays.keepOffer({ ...offer, until });
    },
    meet(...ids: readonly string[]) {
      for (const id of ids) places.meet({ id });
    },
    /** Opens the page of a phrase, without its sound. */
    openPage(id: string) {
      places.open({ id });
    },
    hearOld() {
      for (const id of metDays.offer()?.lines ?? []) metDays.repeat(id);
    },
    leaveOld(...others: readonly string[]) {
      passed([...others, ...(metDays.offer()?.lines ?? [])]);
    },
    end: () => endOfDay({ content, metDays, places: places.read(), hasPaidAccess: false }),
    done: () => doneDay({ content, metDays, places: places.read(), hasPaidAccess: false }),
  };
}
