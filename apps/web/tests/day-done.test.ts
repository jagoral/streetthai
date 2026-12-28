import {
  createContentCatalog,
  libraryFrom,
  type ContentCatalog,
  type PhraseAccess,
} from "@streetthai/content";
import { expect, test } from "vitest";
import type { AfterTheEnd } from "../src/features/old-lines/after-the-end.ts";
import { doneDay, endOfDay } from "../src/features/old-lines/day-done.ts";
import { createMetDaysStore } from "../src/features/old-lines/met-days.ts";
import { daySteps } from "../src/features/old-lines/day-steps.ts";
import { chooseDay } from "../src/features/old-lines/end-of-day.ts";
import { nextOnHome } from "../src/features/topics/next-phrase.ts";
import { createPlaceStore } from "../src/features/topics/places.ts";
import { course, oldPhrasesCatalog as content } from "./old-phrases-library.ts";
import { topicOf } from "./topic-library.ts";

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

test("the first day ends after its Scene too, and Next on its last phrase leads there", () => {
  const phone = device();
  phone.open();
  expect(phone.offered()).toEqual([]);
  phone.meet(...breakfast.slice(0, -1));
  expect(phone.done()).toBeUndefined();
  expect(phone.end()).toEqual({ until: breakfast.at(-1) });
  phone.meet(...breakfast.slice(-1));
  phone.open();
  expect(phone.done()).toMatchObject({ scene: { id: "breakfast" }, next: { id: snack[0] } });
  phone.openPage(snack[0] ?? "");
  expect(phone.done()).toBeUndefined();
});

test("a Learner who goes on in another Topic ends the day there", () => {
  const phone = secondDay();
  phone.hearOld();
  phone.meet(...snack.slice(0, 1));
  phone.learnNext("use-meter");
  phone.open();
  expect(phone.until()).toBe("stop-here");
  phone.meet("use-meter", "turn-left-here", "stop-here");
  expect(phone.done()).toMatchObject({ scene: { id: "taxi" }, next: { id: snack[1] } });
});

test("each move of the end is counted, and stays counted after a reload and when the offer is written again", () => {
  const phone = secondDay();
  expect(phone.moved()).toBeUndefined();
  for (const [index, id] of ["use-meter", "learning-thai", "use-meter"].entries()) {
    phone.learnNext(id);
    phone.open();
    expect(phone.moved()).toBe(index + 1);
  }
  phone.open();
  phone.leaveBefore();
  phone.reload();
  phone.open();
  expect(phone.moved()).toBe(3);
});

test("a Topic that is chosen after the new phrases of today comes next, and the day stays done", () => {
  const phone = longerDay();
  phone.meet(...snack.slice(1));
  phone.learnNext("use-meter");
  phone.open();
  expect(phone.until()).toBe(snack.at(-1));
  expect(phone.done()?.next).toMatchObject({ name: "The Topic getting-around", isChosen: true });
  expect(phone.steps()).toEqual([
    "done: Repeat 4 phrases",
    "done: Learn “The Scene snack” 5 phrases",
  ]);
});

test("a Topic that is chosen after the end changes what comes next, and the day stays done", () => {
  const phone = doneToday();
  phone.learnNext("use-meter");
  phone.open();
  expect(phone.done()?.next).toMatchObject({
    id: "use-meter",
    topic: { id: "getting-around" },
    name: "The Topic getting-around",
    isNewTopic: true,
    waits: "“The Topic first-days” waits at phrase 11 and comes back after that.",
  });
  expect(phone.steps().every((step) => step.startsWith("done"))).toBe(true);
  phone.meet("use-meter");
  expect(phone.done()).toBeUndefined();
  expect(phone.steps().at(-1)).toBe("now: Learn “The Scene taxi” 1 of 3 done");
});

test("the Topic before comes back by itself once the chosen one is finished", () => {
  const phone = doneToday();
  phone.learnNext("use-meter");
  phone.meet("use-meter", "turn-left-here", "stop-here");
  expect(phone.next()).toBe(course[10]);
});

test("the steps of a day: old phrases, and the new ones with how many are done", () => {
  const phone = longerDay({ hasLeftOld: false });
  expect(phone.steps()).toEqual([
    "now: Repeat 4 phrases",
    "later: Learn “The Scene snack” 1 of 5 done",
  ]);
  phone.leaveBefore();
  phone.meet(...snack.slice(1, 3));
  expect(phone.steps()).toEqual([
    "done: Repeat 4 phrases",
    "now: Learn “The Scene snack” 3 of 5 done",
  ]);
  phone.meet(...snack.slice(3));
  expect(phone.steps().map((step) => step.split(":")[0])).toEqual(["done", "done"]);
});

test("the first day has the conversation as its first step, and only the new phrases without it", () => {
  const phone = device();
  phone.open();
  expect(phone.steps(true)).toEqual([
    "done: Introduction: your first conversation",
    "now: Learn “The Scene breakfast” 5 phrases",
  ]);
  expect(phone.steps()).toEqual(["now: Learn “The Scene breakfast” 5 phrases"]);
});

test("whoever goes on after the end sees what they learn then, and somebody who knows everything only repeats", () => {
  const phone = doneToday();
  phone.openPage(course[10] ?? "");
  expect(phone.steps().at(-1)).toBe("now: Learn “The Scene way” 4 phrases");
  const all = device();
  all.open();
  all.meet(...course, "use-meter", "turn-left-here", "stop-here");
  all.at(24 + 9);
  all.open();
  expect(all.steps()).toEqual(["now: Repeat 4 phrases"]);
  all.leaveOld();
  expect(all.steps()).toEqual(["done: Repeat 4 phrases"]);
});

test("the Pass brings new phrases to somebody who knew everything, also after a repeat today", () => {
  const catalog = library({ pay }, { access: "pass", scenes: { way } });
  const sameDay = device(catalog);
  sameDay.meet(...pay);
  const nextDay = dayAfterLearning(pay, catalog);
  nextDay.open();
  nextDay.hearOld();
  for (const phone of [sameDay, nextDay]) {
    phone.open();
    phone.buyPass();
    phone.open();
    expect(phone.until()).toBe(way.at(-1));
    expect(phone.steps().at(-1)).toBe("now: Learn “The Scene way” 3 phrases");
  }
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
  expect(phone.end()).toEqual({ until });
  phone.meet(...breakfast.slice(2));
  expect(phone.end()).toEqual({ until });
  expect(phone.done()).toMatchObject({ scene: { id: "breakfast" } });
  phone.openPage(snack[0] ?? "");
  expect(phone.end()).toBeUndefined();
});

test("with more of them the last new one ends the day too, and nobody has to repeat the others", () => {
  const phone = longerDay();
  expect(phone.end()).toEqual({ until: snack.at(-1) });
  phone.meet(...snack.slice(1));
  expect(phone.done()).toMatchObject({ next: { name: "The Scene way" } });
  expect(phone.steps()).toEqual([
    "done: Repeat 4 phrases",
    "done: Learn “The Scene snack” 5 phrases",
  ]);
});

test("the other old ones are a step while the Learner repeats them, and after it for as many as they heard", () => {
  const phone = longerDay();
  phone.meet(...snack.slice(1));
  expect(phone.steps(false, "more").at(-1)).toBe("now: Repeat 2 more phrases");
  phone.hear(...(phone.offered()?.slice(4, 5) ?? []));
  expect(phone.steps().at(-1)).toBe("done: Repeat one more phrase");
  expect(phone.done()).toBeDefined();
  phone.hearOld();
  expect(phone.steps().at(-1)).toBe("done: Repeat 2 more phrases");
});

test("the last new phrase ends nothing where no new one follows", () => {
  const last = device();
  last.open();
  last.meet(...course, "use-meter", "turn-left-here");
  last.at(24 + 9);
  last.open();
  last.leaveOld();
  expect(last.end()).toBeUndefined();
});

const pay = ["how-much", "takeaway", "pay-cash"];
const way = ["learning-thai", "dont-understand", "speak-slowly"];

test.each([
  ["last", [...pay, "pay-by-card"]],
  ["first", ["pay-by-card", ...pay]],
  ["in the middle", ["how-much", "pay-by-card", "takeaway", "pay-cash"]],
])("a phrase that a release adds %s to a finished Scene is not a whole day", (_, scene) => {
  const phone = dayAfterLearning(pay, library({ pay, way }));
  phone.release(library({ pay: scene, way }));
  phone.open();
  phone.hearOld();
  phone.meet("pay-by-card");
  expect(phone.done()).toBeUndefined();
  phone.meet(...way.slice(0, -1));
  expect(phone.end()).toBeUndefined();
  expect(phone.done()).toBeUndefined();
});

test("it ends with the last phrase of the next Scene, before a third one", () => {
  const third = ["use-meter", "turn-left-here", "stop-here"];
  const phone = dayAfterLearning(pay, library({ pay, way, third }));
  phone.release(library({ pay: [...pay, "pay-by-card"], way, third }));
  phone.open();
  phone.hearOld();
  expect(phone.end()).toEqual({ until: "speak-slowly" });
  phone.meet("pay-by-card", ...way);
  expect(phone.done()).toMatchObject({ scene: { id: "way" }, next: { name: "The Scene third" } });
});

test("a release in the middle of the day changes nothing about this day", () => {
  const phone = dayAfterLearning(pay, library({ pay, way }));
  phone.open();
  expect(phone.until()).toBe("speak-slowly");
  phone.hearOld();
  phone.meet(...way.slice(0, 1));
  phone.release(library({ pay: [...pay, "pay-by-card"], way, third: ["stop-here"] }));
  phone.reload();
  phone.open();
  expect(phone.until()).toBe("speak-slowly");
});

test("the next Scene may be in another free Topic, but never in one behind the Pass", () => {
  const added = { pay: [...pay, "pay-by-card"] };
  const inFree = dayAfterLearning(pay, library({ pay }, { access: "free", scenes: { way } }));
  inFree.release(library(added, { access: "free", scenes: { way } }));
  inFree.open();
  expect(inFree.until()).toBe("speak-slowly");

  const locked = library(added, { access: "pass", scenes: { way } });
  const inPass = dayAfterLearning(pay, library({ pay }, { access: "pass", scenes: { way } }));
  inPass.release(locked);
  inPass.open();
  expect(inPass.until()).toBe("pay-by-card");

  const withPass = dayAfterLearning(pay, library({ pay }, { access: "pass", scenes: { way } }));
  withPass.release(locked);
  withPass.buyPass();
  withPass.open();
  expect(withPass.until()).toBe("speak-slowly");
});

test.each([
  ["without the Pass", false],
  ["with the Pass", true],
])("a learned phrase that leaves for a paid Topic and a new one in its place, %s", (_, hasPass) => {
  const before = ["how-much", "pay-by-scan", "takeaway"];
  const after = ["how-much", "pay-by-card", "takeaway"];
  const shop = ["split-bill", "pay-by-scan", "less-sweet"];
  const phone = dayAfterLearning(before, library({ pay: before, way }));
  phone.release(library({ pay: after, way }, { access: "pass", scenes: { shop } }));
  if (hasPass) phone.buyPass();
  phone.open();
  expect(phone.offered()).toEqual(hasPass ? before : ["how-much", "takeaway"]);
  expect(phone.next()).toBe("pay-by-card");
  expect(phone.until()).toBe("speak-slowly");
  phone.hearOld();
  phone.meet("pay-by-card", ...way.slice(0, -1));
  expect(phone.done()).toBeUndefined();
  phone.meet("speak-slowly");
  expect(phone.done()?.scene.id).toBe(hasPass ? "way" : undefined);
});

test("a day whose last phrase a release moves behind the Pass does not say that it is done", () => {
  const phone = dayAfterLearning(pay, library({ pay, way }));
  phone.open();
  phone.hearOld();
  phone.meet(...way);
  phone.release(
    library(
      { pay, way: way.slice(0, 2), third: ["stop-here"] },
      { access: "pass", scenes: { more: way.slice(2) } },
    ),
  );
  expect(phone.end()).toBeUndefined();
  expect(phone.done()).toBeUndefined();
});

test("three new phrases of a begun Scene are enough for a day, and so is a whole short one", () => {
  const phone = dayAfterLearning(snack.slice(0, 2), library({ snack, way }));
  phone.open();
  expect(phone.until()).toBe(snack.at(-1));
  const short = dayAfterLearning(pay, library({ pay, short: ["stop-here"], way }));
  short.open();
  expect(short.until()).toBe("stop-here");
});

function dayAfterLearning(ids: readonly string[], catalog: ContentCatalog) {
  const phone = device(catalog);
  phone.open();
  phone.meet(...ids);
  phone.at(24 + 9);
  return phone;
}

type Scenes = Readonly<Record<string, readonly string[]>>;

interface OtherTopic {
  access: PhraseAccess;
  scenes: Scenes;
}

function library(scenes: Scenes, other?: OtherTopic): ContentCatalog {
  const packs = [topicOf({ id: "first-days", access: "free", scenes })];
  if (other !== undefined) packs.push(topicOf({ id: "getting-around", ...other }));
  return createContentCatalog("internal", libraryFrom(packs));
}

/** A phone on the second day of somebody who learned only two phrases on the first one. */
function shortDay() {
  const phone = device();
  phone.open();
  phone.meet(...breakfast.slice(0, 2));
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

/** The second day of somebody who learned six phrases on the first one, so two old ones come after the new ones. */
function longerDay({ hasLeftOld = true } = {}) {
  const phone = device();
  phone.open();
  phone.meet(...breakfast, ...snack.slice(0, 1));
  phone.at(24 + 9);
  phone.open();
  if (hasLeftOld) phone.leaveBefore();
  return phone;
}

function doneToday() {
  const phone = secondDay();
  phone.hearOld();
  phone.meet(...snack);
  return phone;
}

/** The library can change while the phone is used, as after a release. */
function device(first: ContentCatalog = content) {
  let catalog = first;
  const kept = new Map<string, string>();
  const storage = {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
  };
  let firstDay = 5;
  let time = new Date(2026, 0, firstDay, 9);
  const create = () => {
    const metDays = createMetDaysStore(() => storage, { now: () => time });
    return { metDays, places: createPlaceStore(() => storage, metDays) };
  };
  let { metDays, places } = create();
  const passed = (ids: readonly string[]) => {
    const offer = metDays.offer();
    if (offer !== undefined) metDays.keepOffer({ ...offer, passed: ids });
  };
  let hasPaidAccess = false;
  const source = () => ({ content: catalog, metDays, places: places.read(), hasPaidAccess });
  return {
    release(next: ContentCatalog) {
      catalog = next;
    },
    buyPass() {
      hasPaidAccess = true;
    },
    until: () => metDays.offer()?.until,
    moved: () => metDays.offer()?.moved,
    offered: () => metDays.offer()?.lines,
    next: () => nextOnHome(catalog.topics, places.read(), hasPaidAccess)?.phrase.id,
    /** The clock of the phone shows this hour, counted from the start of its day. */
    at(hour: number, minute = 0) {
      time = new Date(2026, 0, firstDay, hour, minute);
    },
    /** Counts the hours from the day of now on. */
    startOver() {
      firstDay = time.getDate();
    },
    reload() {
      ({ metDays, places } = create());
    },
    /** What Home does when it opens: it chooses what today brings. */
    open() {
      chooseDay(source());
    },
    meet(...ids: readonly string[]) {
      for (const id of ids) places.meet({ id });
    },
    /** Opens the page of a phrase, without its sound. */
    openPage(id: string) {
      places.open({ id });
    },
    hear(...ids: readonly string[]) {
      for (const id of ids) metDays.repeat(id);
    },
    hearOld() {
      for (const id of metDays.offer()?.lines ?? []) metDays.repeat(id);
    },
    leaveOld(...others: readonly string[]) {
      passed([...others, ...(metDays.offer()?.lines ?? [])]);
    },
    /** Leaves the old phrases that come before the new ones. */
    leaveBefore() {
      passed(metDays.offer()?.lines.slice(0, 4) ?? []);
    },
    /** What "Learn this next" remembers in the Topic of this phrase. */
    learnNext(id: string) {
      places.open({ id });
      places.start({ id });
    },
    /** The program of today as Home shows it. */
    steps: (hadConversation = false, takesUp?: AfterTheEnd) =>
      daySteps({ ...source(), hadConversation, takesUp }).map(({ state, text, detail }) =>
        [`${state}: ${text}`, detail].filter((part) => part !== undefined).join(" "),
      ),
    end: () => endOfDay(source()),
    done: () => doneDay(source()),
  };
}
