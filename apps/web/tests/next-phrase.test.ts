import type { PhraseAccess, PhraseSummary, TopicSummary } from "@streetthai/content";
import { expect, test } from "vitest";
import {
  nextOnHome,
  phraseAfterBuildUp,
  startOfTopic,
  type NextPhrase,
} from "../src/features/topics/next-phrase.ts";
import { openedIds, progressIn } from "../src/features/topics/opened-phrases.ts";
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

test("a Topic goes on where it was left when its turn comes, and Home passes by one that is done", () => {
  const store = placeStore();
  open(store, "water");
  open(store, "thanks");
  expect(shown(nextOnHome(topics, store.read(), false))).toBe("first-days/food/bill 1");
  open(store, "bill");
  open(store, "thanks");
  expect(shown(nextOnHome(topics, store.read(), false))).toBe("greetings/hello/hi 0");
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
  open(store, "bill");
  expect(shown(nextOnHome(topics, store.read(), true))).toBe("taxi/ride/stop 0");
  open(store, "stop");
  expect(shown(nextOnHome(topics, store.read(), true))).toBe("taxi/ride/meter 1");
  expect(shown(nextOnHome(topics, store.read(), false))).toBe("greetings/hello/hi 0");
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

function walk(store: PlaceStore, hasPaidAccess: boolean, steps: number): string[] {
  return Array.from({ length: steps }, () => {
    const next = nextOnHome(topics, store.read(), hasPaidAccess);
    if (next !== undefined) store.open(next.phrase);
    return shown(next);
  });
}

function shown(next: NextPhrase | undefined): string {
  return next === undefined
    ? "nothing"
    : `${next.topic.id}/${next.scene.id}/${next.phrase.id} ${next.index}`;
}

function open(store: PlaceStore, id: string): void {
  const phrase = topics.flatMap(phrasesOf).find((candidate) => candidate.id === id);
  if (phrase === undefined) throw new Error(`no Topic has ${id}`);
  store.open(phrase);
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

test("a sentence that was only built counts as opened, and moves the place of nobody", () => {
  const store = placeStore();
  open(store, "stop");
  const home = shown(nextOnHome(topics, store.read(), true));
  const start = shown(startOfTopic(taxi, store.read()));
  store.build({ id: "meter" });
  store.build({ id: "hi" });
  expect(openedIds(store.read())).toEqual(new Set(["stop", "meter", "hi"]));
  expect(progressIn(taxi, store.read()).isFinished).toBe(true);
  expect(shown(nextOnHome(topics, store.read(), true))).toBe(home);
  expect(shown(startOfTopic(taxi, store.read()))).toBe(start);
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
