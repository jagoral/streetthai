import type { PhraseAccess, PhraseSummary, TopicSummary } from "@streetthai/content";
import { expect, test } from "vitest";
import {
  finishedBefore,
  nextOnHome,
  phraseAfterBuildUp,
  startOfTopic,
  type NextPhrase,
} from "../src/features/topics/next-phrase.ts";
import { doneIds, progressIn } from "../src/features/topics/opened-phrases.ts";
import { parsePlaces } from "../src/features/topics/places.parse.ts";
import {
  createPlaceStore,
  noPlaces,
  placesKey,
  type PlaceStore,
} from "../src/features/topics/places.ts";

const greetings = topicOf("greetings", "free", { hello: ["hi", "bye"], more: ["thanks"] });
const firstDays = topicOf("first-days", "free", { food: ["water", "bill"] });
const taxi = topicOf("taxi", "pass", { ride: ["stop", "meter"] });
const market = topicOf("market", "pass", { stall: ["price"] });
const topics = [greetings, firstDays, taxi, market];

const city = topicOf("city", "free", {
  meal: ["soup", "rice"],
  help: ["lost", "police", "doctor"],
});
const course = [greetings, city, firstDays];

test("a first visit starts with the first Scene of the first free Topic, with nothing done", () => {
  expect(shown(nextOnHome([taxi, ...topics], noPlaces, false))).toBe("greetings/hello/hi 0");
});

test("Home goes on after the last opened phrase, and into the next Scene and Topic", () => {
  const store = placeStore();
  expect(walk(store, false, 4)).toEqual([
    "greetings/hello/hi 0",
    "greetings/hello/bye 1",
    "greetings/more/thanks 0",
    "first-days/food/water 0",
  ]);
});

test("looking back at a phrase, in this Topic or another, never takes away what was reached", () => {
  const store = placeStore();
  for (const id of ["hi", "bye", "thanks", "water"]) open(store, id);
  for (const id of ["hi", "thanks", "bye", "water"]) {
    open(store, id);
    expect(shown(nextOnHome(topics, store.read(), false))).toBe("first-days/food/bill 1");
  }
});

test("while a phrase is left to open, opening a known one again leaves Home where it was", () => {
  const ids = topics.flatMap((topic) => phrasesOf(topic).map(({ id }) => id));
  for (const one of ids) {
    for (const two of ids) {
      for (const three of ids) {
        const store = placeStore();
        for (const id of [one, two, three]) open(store, id);
        for (const hasPaidAccess of [true, false]) {
          const before = shown(nextOnHome(topics, store.read(), hasPaidAccess));
          for (const again of [one, two, three]) {
            open(store, again);
            const after = shown(nextOnHome(topics, store.read(), hasPaidAccess));
            expect(after, `${one} ${two} ${three}, then ${again}`).toBe(before);
          }
        }
      }
    }
  }
});

test("phrases opened ahead, one or a few from the middle of a Topic, leave Home at the lesson", () => {
  const ahead = [["lost"], ["lost", "police", "doctor"], ["soup"], ["bill"], ["soup", "bill"]];
  for (const ids of ahead) {
    expect(homeAfter(["hi", ...ids]), `${ids}`).toBe("greetings/hello/bye 1");
  }
  expect(homeAfter(["hi", "thanks"])).toBe("greetings/hello/bye 1");
});

test("Home goes on in a later Topic begun with its first two phrases, and then comes back", () => {
  expect(homeAfter(["hi", "soup", "rice"])).toBe("city/help/lost 0");
  expect(homeAfter(["hi", "soup", "rice", "doctor"])).toBe("city/help/lost 0");
  expect(homeAfter(["hi", "soup", "rice", "lost", "police", "doctor"])).toBe(
    "greetings/hello/bye 1",
  );
});

test("Start of a later Topic counts from its first phrase, until the Topic is finished", () => {
  const store = placeStore();
  open(store, "hi");
  start(store, "soup");
  expect(homeNow(store)).toBe("greetings/hello/bye 1");
  open(store, "soup");
  expect(homeNow(store)).toBe("city/meal/rice 1");
  for (const id of ["rice", "lost", "police"]) open(store, id);
  expect(homeNow(store)).toBe("city/help/doctor 2");
  open(store, "doctor");
  expect(homeNow(store)).toBe("greetings/hello/bye 1");
});

test("without Start the same phrase leaves Home at the lesson, and Continue after it goes on there", () => {
  const store = placeStore();
  for (const id of ["hi", "lost"]) open(store, id);
  expect(homeNow(store)).toBe("greetings/hello/bye 1");
  start(store, "soup");
  open(store, "soup");
  expect(homeNow(store)).toBe("city/meal/rice 1");
});

test("of a Topic that was started and one that was gone on with after it, Home takes the newer one", () => {
  const store = placeStore();
  for (const id of ["water", "soup"]) {
    start(store, id);
    open(store, id);
  }
  expect(homeNow(store)).toBe("city/meal/rice 1");
  for (const id of ["hi", "bye"]) open(store, id);
  expect(homeNow(store)).toBe("greetings/more/thanks 0");
  open(store, "thanks");
  expect(homeNow(store)).toBe("city/meal/rice 1");
});

test("a Topic that was started keeps Home, also when an update puts a new phrase before", () => {
  const grown = topicOf("city", "free", { meal: ["menu", "soup", "rice"] });
  const places = { opened: ["hi", "soup"], recent: ["hi", "soup"], started: ["soup"] };
  expect(shown(nextOnHome([greetings, grown], places, false))).toBe("city/meal/menu 0");
});

test.each([
  ["last", ["bed", "key", "towel", "slept-well"]],
  ["in the middle", ["bed", "key", "slept-well", "towel"]],
])(
  "a phrase that was started and then moves to a paid Topic, %s there, leaves Home where it was",
  (_, night) => {
    const hotel = topicOf("hotel", "pass", { night });
    const friends = topicOf("friends", "free", { meet: ["how-are-you", "see-you", "good-luck"] });
    const places = {
      opened: ["hi", "bye", "thanks", "slept-well", "how-are-you"],
      recent: ["hi", "bye", "thanks", "how-are-you", "slept-well"],
      started: ["hi", "slept-well"],
    };
    for (const hasPass of [false, true]) {
      const home = nextOnHome([greetings, friends, hotel], places, hasPass);
      expect(shown(home)).toBe("friends/meet/see-you 1");
    }
  },
);

test("a phrase that was met in its paid Topic counts as done where it is free now", () => {
  const now = topicOf("city", "free", { meal: ["eat-here", "soup", "rice"] });
  const places = { opened: ["eat-here"], recent: ["eat-here"], started: ["eat-here"] };
  expect(shown(nextOnHome([now], places, false))).toBe("city/meal/soup 1");
});

test("somebody who has finished a Topic does the new phrases of all its Scenes, one after another", () => {
  const now = topicOf("city", "free", {
    order: ["eat-here", "soup", "rice"],
    pay: ["bill", "no-bag", "card", "cash", "to-this-place"],
  });
  const store = placeStore();
  for (const id of ["soup", "rice", "bill", "cash"]) store.meet({ id });
  const steps = Array.from({ length: 5 }, () => {
    const next = nextOnHome([now, firstDays], store.read(), false);
    if (next !== undefined) store.meet(next.phrase);
    return shown(next);
  });
  expect(steps).toEqual([
    "city/order/eat-here 0",
    "city/pay/no-bag 1",
    "city/pay/card 2",
    "city/pay/to-this-place 4",
    "first-days/food/water 0",
  ]);
});

test("phrases from the middle do not take Home from a Topic that was started after them", () => {
  const store = placeStore();
  for (const id of ["hi", "bye"]) open(store, id);
  start(store, "soup");
  open(store, "soup");
  expect(homeNow(store)).toBe("city/meal/rice 1");
  open(store, "police");
  expect(homeNow(store)).toBe("city/meal/rice 1");
});

test("a sentence that was only built begins no Topic, and leaves no gap in one gone through in order", () => {
  const store = placeStore();
  for (const id of ["hi", "soup"]) open(store, id);
  store.build({ id: "rice" });
  expect(homeNow(store)).toBe("greetings/hello/bye 1");
  open(store, "lost");
  expect(homeNow(store)).toBe("city/help/police 1");
  expect(shown(startOfTopic(city, store.read()))).toBe("city/help/police 1");
});

test("Home goes through all again once the last new phrase was built", () => {
  const store = placeStore();
  for (const id of ["hi", "bye", "thanks", "water"]) open(store, id);
  store.build({ id: "bill" });
  const home = nextOnHome(topics, store.read(), false);
  expect(shown(home)).toBe("first-days/food/bill 1");
  expect(home?.isRepeat).toBe(true);
});

test("a damaged list of what was unheard, built or started never costs an opened phrase", () => {
  for (const list of ["unheard", "built", "started"]) {
    const kept = JSON.stringify({ opened: ["hi"], recent: ["hi"], [list]: 7 });
    expect(parsePlaces(kept)?.opened, `${list}`).toEqual(["hi"]);
  }
});

test("a Topic that a Build-up finished does not hold Home", () => {
  const store = placeStore();
  open(store, "hi");
  start(store, "water");
  open(store, "water");
  expect(homeNow(store)).toBe("first-days/food/bill 1");
  store.build({ id: "bill" });
  expect(homeNow(store)).toBe("greetings/hello/bye 1");
  expect(nextOnHome(course, store.read(), false)?.isRepeat).toBe(false);
});

test("a phrase that was renamed after Start led to it still counts as started", () => {
  const spicy = topicOf("spicy", "free", { order: ["less-spicy", "egg", "holy-basil"] });
  const kept = ["hi", "medium-spicy"];
  const places = { opened: kept, recent: kept };
  const home = (started: readonly string[]) =>
    shown(nextOnHome([greetings, spicy], { ...places, started }, false));
  expect(home([])).toBe("greetings/hello/bye 1");
  expect(home(["medium-spicy"])).toBe("spicy/order/egg 1");
});

test("a paid Topic that was started waits while the Pass has ended", () => {
  const places = { opened: ["hi", "stop"], recent: ["hi", "stop"], started: ["stop"] };
  expect(shown(nextOnHome(topics, places, true))).toBe("taxi/ride/meter 1");
  expect(shown(nextOnHome(topics, places, false))).toBe("greetings/hello/bye 1");
});

test("a Learner from before this rule keeps a later Topic that was gone through in order", () => {
  expect(homeAfter(["hi", "thanks", "soup", "rice", "lost"])).toBe("city/help/police 1");
  expect(homeAfter(["hi", "lost", "police"])).toBe("greetings/hello/bye 1");
});

test("a Topic is begun with its first two phrases, whichever of them was opened first", () => {
  expect(homeAfter(["hi", "rice"])).toBe("greetings/hello/bye 1");
  expect(homeAfter(["hi", "rice", "soup"])).toBe("city/help/lost 0");
});

test("a new first phrase in an update sends Home to the lesson, and then the Topic goes on", () => {
  const updated = [greetings, topicOf("city", "free", { meal: ["menu", "soup", "rice", "bowl"] })];
  const after = (opened: readonly string[]) =>
    shown(nextOnHome(updated, { opened, recent: opened }, false));
  expect(after(["hi", "soup", "rice"])).toBe("greetings/hello/bye 1");
  expect(after(["hi", "soup", "rice", "menu"])).toBe("city/meal/bowl 3");
});

test("a renamed phrase counts where its replacement stands", () => {
  const spicy = topicOf("spicy", "free", { order: ["less-spicy", "egg", "holy-basil"] });
  const opened = ["hi", "medium-spicy", "egg"];
  expect(shown(nextOnHome([greetings, spicy], { opened, recent: opened }, false))).toBe(
    "spicy/order/holy-basil 2",
  );
});

test("a paid Topic that was begun waits while the Pass has ended", () => {
  const ride = topicOf("ride", "pass", { taxi: ["stop", "meter", "left"] });
  const opened = ["hi", "stop", "meter"];
  const home = (hasPaidAccess: boolean) =>
    shown(nextOnHome([greetings, ride], { opened, recent: opened }, hasPaidAccess));
  expect([home(true), home(false), home(true)]).toEqual([
    "ride/taxi/left 2",
    "greetings/hello/bye 1",
    "ride/taxi/left 2",
  ]);
});

test("of two Topics that were begun, Home goes on in the newer one, and then in the other", () => {
  const both = ["hi", "soup", "rice", "bye"];
  expect(homeAfter(both)).toBe("greetings/more/thanks 0");
  expect(homeAfter([...both, "thanks"])).toBe("city/help/lost 0");
});

test("a Topic goes on where it was left when its turn comes, and Home passes by one that is done", () => {
  const store = placeStore();
  for (const id of ["water", "hi", "bye", "thanks"]) open(store, id);
  expect(shown(nextOnHome(topics, store.read(), true))).toBe("first-days/food/bill 1");
  open(store, "bill");
  expect(shown(nextOnHome(topics, store.read(), true))).toBe("taxi/ride/stop 0");
});

test("after the last free phrase, Home takes up what was passed over, and then goes through all again", () => {
  const store = placeStore();
  open(store, "hi");
  open(store, "bill");
  expect(shown(nextOnHome(topics, store.read(), false))).toBe("greetings/hello/bye 1");
  expect(walk(store, false, 6)).toEqual([
    "greetings/hello/bye 1",
    "greetings/more/thanks 0",
    "first-days/food/water 0",
    "first-days/food/bill 1",
    "greetings/hello/hi 0",
    "greetings/hello/bye 1",
  ]);
});

test("paid Topics follow the free ones with paid access, and Home never opens one without it", () => {
  const store = placeStore();
  for (const id of ["hi", "bye", "thanks", "water", "bill"]) open(store, id);
  expect(shown(nextOnHome(topics, store.read(), true))).toBe("taxi/ride/stop 0");
  open(store, "stop");
  expect(shown(nextOnHome(topics, store.read(), true))).toBe("taxi/ride/meter 1");
  expect(shown(nextOnHome(topics, store.read(), false))).toBe("greetings/hello/hi 0");
});

test("a Topic that was just finished is named until a second phrase of the next one is done", () => {
  const store = placeStore();
  open(store, "hi");
  open(store, "bye");
  expect(justFinished(store)).toBeUndefined();
  open(store, "thanks");
  expect(justFinished(store)).toBe("greetings");
  open(store, "bye");
  expect(justFinished(store), "a look back at it").toBe("greetings");
  const next = nextOnHome(course, store.read(), false);
  open(store, "soup");
  expect(next && finishedBefore(course, store.read(), next)?.id, "its sound plays").toBe(
    "greetings",
  );
  expect(justFinished(store)).toBeUndefined();
});

test("no Topic is named when Home comes from one that is not finished, or when all is done", () => {
  const ahead = placeStore();
  for (const id of ["hi", "bye", "thanks", "lost"]) open(ahead, id);
  expect(justFinished(ahead)).toBeUndefined();
  const all = placeStore();
  for (const id of course.flatMap(phrasesOf).map((one) => one.id)) open(all, id);
  expect(justFinished(all)).toBeUndefined();
});

test("whatever was opened, Home shows a phrase the Learner may open, in its own Scene", () => {
  const ids = topics.flatMap((topic) => phrasesOf(topic).map(({ id }) => id));
  const walks = ids.flatMap((one) => ids.flatMap((two) => ids.map((three) => [one, two, three])));
  for (const opened of walks) {
    const store = placeStore();
    for (const id of opened) open(store, id);
    for (const hasPaidAccess of [true, false]) {
      const next = nextOnHome(topics, store.read(), hasPaidAccess);
      expect(next?.scene.phrases[next.index]).toBe(next?.phrase);
      expect(hasPaidAccess || next?.topic.access === "free", `${opened}`).toBe(true);
    }
  }
});

test("Start of a Topic opens the phrase after its place, and the first one after the last", () => {
  const store = placeStore();
  expect(shown(startOfTopic(taxi, store.read()))).toBe("taxi/ride/stop 0");
  open(store, "stop");
  open(store, "hi");
  expect(shown(startOfTopic(taxi, store.read()))).toBe("taxi/ride/meter 1");
  open(store, "meter");
  expect(shown(startOfTopic(taxi, store.read()))).toBe("taxi/ride/stop 0");
  open(store, "stop");
  expect(shown(startOfTopic(taxi, store.read()))).toBe("taxi/ride/meter 1");
});

test("a Topic that is gone through again keeps its place there, also after a phrase of another one", () => {
  const store = placeStore();
  for (const id of ["water", "bill", "stop", "meter", "stop", "hi"]) open(store, id);
  expect(shown(startOfTopic(taxi, store.read()))).toBe("taxi/ride/meter 1");
});

test("after a Build-up comes a phrase that was not opened, first in its Scene and then in its Topic", () => {
  const stalls = topicOf("market", "free", {
    greet: ["hello", "bye"],
    fruit: ["ripe", "sweet", "cut"],
    pay: ["cash", "card"],
  });
  const after = (...opened: readonly string[]) =>
    phraseAfterBuildUp(stalls, { id: "sweet" }, { opened, recent: opened })?.id;
  expect(after()).toBe("ripe");
  expect(after("ripe"), "not the sentence that was just built").toBe("cut");
  expect(after("elsewhere")).toBe("ripe");
  const left = { opened: ["ripe", "cut"], unheard: ["cut"], recent: ["ripe", "cut"] };
  expect(phraseAfterBuildUp(stalls, { id: "sweet" }, left)?.id, "it was only opened").toBe("cut");
  expect(after("ripe", "sweet", "cut")).toBe("cash");
  expect(after("cash", "ripe", "cut")).toBe("card");
  expect(after("ripe", "sweet", "cut", "cash", "card")).toBe("hello");
  expect(after("hello", "bye", "ripe", "cut", "cash", "card")).toBeUndefined();
  expect(after("hello", "bye", "ripe", "sweet", "cut", "cash", "card")).toBeUndefined();
});

test("a phrase that this build does not have counts for nothing", () => {
  const places = { opened: ["gone"], recent: ["gone"] };
  expect(shown(nextOnHome(topics, places, false))).toBe("greetings/hello/hi 0");
  expect(nextOnHome([], places, false)).toBeUndefined();
});

test("the device keeps the places, tells who listens, and says nothing when nothing changes", () => {
  const device = new Map<string, string>();
  const store = placeStore(device);
  let changes = 0;
  const stop = store.subscribe(() => (changes += 1));
  open(store, "hi");
  const places = store.read();
  open(store, "hi");
  expect(store.read()).toBe(places);
  expect(changes).toBe(1);
  open(store, "stop");
  stop();
  open(store, "price");
  expect(changes).toBe(2);
  expect(placeStore(device).read()).toEqual({
    opened: ["hi", "stop", "price"],
    recent: ["hi", "stop", "price"],
  });
});

test("the device keeps what was started, for a Learner with older places too, and keeps it once", () => {
  const older = { opened: ["hi"], recent: ["hi"] };
  const device = new Map([[placesKey, JSON.stringify(older)]]);
  const store = placeStore(device);
  expect(store.read()).toEqual(older);
  start(store, "soup");
  const places = store.read();
  start(store, "soup");
  expect(store.read()).toBe(places);
  open(store, "soup");
  expect(placeStore(device).read()).toEqual({
    opened: ["hi", "soup"],
    recent: ["hi", "soup"],
    started: ["soup"],
  });
});

test("an unreadable started value takes no opened phrase away", () => {
  for (const started of ["soup", { city: "soup" }, [1], null]) {
    const kept = JSON.stringify({ opened: ["hi"], recent: ["hi"], started });
    expect(parsePlaces(kept)).toEqual({ opened: ["hi"], recent: ["hi"] });
  }
});

test("blocked storage keeps what was started until a reload", () => {
  const blocked = createPlaceStore(() => {
    throw new DOMException("blocked", "SecurityError");
  });
  start(blocked, "soup");
  open(blocked, "soup");
  expect(homeNow(blocked)).toBe("city/meal/rice 1");
});

test("a phrase that was only opened is still new, until the Learner has met it", () => {
  const device = new Map<string, string>();
  const store = placeStore(device);
  open(store, "hi");
  store.open(phraseOf("bye"));
  expect([...doneIds(store.read())]).toEqual(["hi"]);
  expect([...doneIds(placeStore(device).read())]).toEqual(["hi"]);
  expect(shown(nextOnHome(topics, store.read(), false))).toContain("/bye ");
  open(store, "bye");
  expect([...doneIds(store.read())]).toEqual(["hi", "bye"]);
  store.open(phraseOf("hi"));
  expect([...doneIds(store.read())]).toEqual(["hi", "bye"]);
});

test("what a device kept before phrases had to be heard stays done", () => {
  const kept = JSON.stringify({ opened: ["hi", "bye"], recent: ["bye", "hi"] });
  const store = placeStore(new Map([[placesKey, kept]]));
  store.open(phraseOf("hi"));
  store.open(phraseOf("thanks"));
  expect([...doneIds(store.read())]).toEqual(["hi", "bye"]);
});

test("Start of a later Topic takes Home there, also while its first phrase is still new", () => {
  const store = placeStore(new Map());
  start(store, "soup");
  store.open(phraseOf("soup"));
  expect(homeNow(store)).toBe("city/meal/soup 0");
});

test("Start of a Topic takes Home there also when its first phrase was opened before, and not heard", () => {
  const store = placeStore(new Map());
  store.open(phraseOf("soup"));
  open(store, "hi");
  open(store, "bye");
  start(store, "soup");
  store.open(phraseOf("soup"));
  expect(homeNow(store)).toBe("city/meal/soup 0");
  open(store, "soup");
  expect(homeNow(store)).toBe("city/meal/rice 1");
});

test("a second tab with an older view takes nothing away from the first", () => {
  const device = new Map<string, string>();
  const [one, two] = [placeStore(device), placeStore(device)];
  open(one, "hi");
  two.read();
  open(one, "bye");
  open(two, "hi");
  expect(placeStore(device).read()).toEqual({ opened: ["hi", "bye"], recent: ["bye", "hi"] });
});

test("a tab takes over what another one has kept, also when it has nothing to add", () => {
  const device = new Map<string, string>();
  const [one, two] = [placeStore(device), placeStore(device)];
  open(one, "hi");
  two.read();
  let changes = 0;
  two.subscribe(() => (changes += 1));
  open(one, "bye");
  open(two, "bye");
  expect(two.read()).toEqual({ opened: ["hi", "bye"], recent: ["hi", "bye"] });
  expect(changes).toBe(1);
});

test("a full storage keeps what it has, and the rest lasts until a reload", () => {
  const device = new Map<string, string>();
  open(placeStore(device), "hi");
  const store = createPlaceStore(() => ({
    getItem: (key) => device.get(key) ?? null,
    setItem: () => {
      throw new DOMException("full", "QuotaExceededError");
    },
  }));
  for (const id of ["bye", "thanks", "bye"]) open(store, id);
  expect(store.read()).toEqual({
    opened: ["hi", "bye", "thanks"],
    recent: ["hi", "thanks", "bye"],
  });
});

test("blocked storage keeps the places until a reload, and an unreadable value counts as none", () => {
  const blocked = createPlaceStore(() => {
    throw new DOMException("blocked", "SecurityError");
  });
  expect(blocked.read()).toEqual(noPlaces);
  open(blocked, "hi");
  expect(blocked.read().opened).toEqual(["hi"]);
  for (const kept of [
    "",
    "{",
    "[]",
    '{"opened":{"greetings":"hi"}}',
    '{"opened":["hi"]}',
    '"hi"',
  ]) {
    expect(parsePlaces(kept)).toBeUndefined();
    expect(placeStore(new Map([[placesKey, kept]])).read()).toEqual(noPlaces);
  }
});

/** What Home shows in `course` once these phrases were opened, in this order. */
function homeAfter(ids: readonly string[]): string {
  return shown(nextOnHome(course, { opened: ids, recent: ids }, false));
}

function walk(store: PlaceStore, hasPaidAccess: boolean, steps: number): string[] {
  return Array.from({ length: steps }, () => {
    const next = nextOnHome(topics, store.read(), hasPaidAccess);
    if (next !== undefined) store.meet(next.phrase);
    return shown(next);
  });
}

function shown(next: NextPhrase | undefined): string {
  return next === undefined
    ? "nothing"
    : `${next.topic.id}/${next.scene.id}/${next.phrase.id} ${next.index}`;
}

function open(store: PlaceStore, id: string): void {
  store.meet(phraseOf(id));
}

/** Presses Start of a Topic, which leads to this phrase. */
function start(store: PlaceStore, id: string): void {
  store.start(phraseOf(id));
}

/** The Topic that Home names as just finished in `course`, without the Pass. */
function justFinished(store: PlaceStore): string | undefined {
  const next = nextOnHome(course, store.read(), false);
  return next && finishedBefore(course, store.read(), next)?.id;
}

/** What Home shows in `course` without the Pass. */
function homeNow(store: PlaceStore): string {
  return shown(nextOnHome(course, store.read(), false));
}

function phraseOf(id: string): PhraseSummary {
  const phrase = [...topics, city].flatMap(phrasesOf).find((candidate) => candidate.id === id);
  if (phrase === undefined) throw new Error(`no Topic has ${id}`);
  return phrase;
}

function placeStore(device = new Map<string, string>()): PlaceStore {
  return createPlaceStore(() => ({
    getItem: (key) => device.get(key) ?? null,
    setItem: (key, value) => void device.set(key, value),
  }));
}

function phrasesOf({ scenes }: TopicSummary): readonly PhraseSummary[] {
  return scenes.flatMap(({ phrases }) => phrases);
}

function topicOf(
  id: string,
  access: PhraseAccess,
  scenes: Readonly<Record<string, readonly string[]>>,
): TopicSummary {
  return {
    id,
    title: id,
    access,
    story: id,
    cultureNotes: [],
    hasPreviewAudio: false,
    scenes: Object.entries(scenes).map(([scene, phrases]) => ({
      id: scene,
      title: scene,
      phrases: phrases.map((phrase) => ({
        id: phrase,
        meaning: phrase,
        topicId: id,
        access,
        tones: { male: "mid", female: "mid" },
        replies: 0,
      })),
      buildUps: [],
    })),
    bestKnown: { id, meaning: id, strokes: { male: [], female: [] } },
  };
}

test("a sentence that was only built counts as opened, on Home and for Start", () => {
  const store = placeStore();
  open(store, "stop");
  expect(shown(nextOnHome(topics, store.read(), true))).toBe("greetings/hello/hi 0");
  const before = shown(startOfTopic(taxi, store.read()));
  store.build({ id: "meter" });
  store.build({ id: "hi" });
  expect(doneIds(store.read())).toEqual(new Set(["stop", "meter", "hi"]));
  expect(progressIn(taxi, store.read()).isFinished).toBe(true);
  expect(shown(nextOnHome(topics, store.read(), true))).toBe("greetings/hello/bye 1");
  expect(shown(startOfTopic(taxi, store.read()))).toBe(before);
  expect(startOfTopic(taxi, store.read())?.isRepeat, "the Topic is finished everywhere").toBe(true);
  expect(phraseAfterBuildUp(taxi, { id: "meter" }, store.read())).toBeUndefined();
  open(store, "meter");
  expect(store.read().built, "opening a phrase keeps what was built").toEqual(["meter", "hi"]);
});

test("places that were kept before a Build-up could count are still read", () => {
  const device = new Map([[placesKey, JSON.stringify({ opened: ["stop"], recent: ["stop"] })]]);
  const store = placeStore(device);
  store.build({ id: "meter" });
  store.build({ id: "meter" });
  expect(placeStore(device).read()).toEqual({
    opened: ["stop"],
    recent: ["stop"],
    built: ["meter"],
  });
});
