import { expect, test } from "vitest";
import {
  conversationKey,
  createConversationStore,
  placeKey,
} from "../src/features/conversation/conversation-store.ts";
import { goOnLabel } from "../src/features/conversation/conversation-copy.ts";
import { places, type Place } from "../src/features/conversation/conversation-run.ts";
import { noChoices } from "../src/features/conversation/conversation-steps.ts";

const choices = { ...noChoices, name: "Jo", country: "another", ownCountry: "Brazil" };

test("the choices are there after a reload", () => {
  const local = storage();
  const store = createConversationStore(() => local);
  expect(store.read()).toEqual(noChoices);
  store.keep(choices);
  expect(createConversationStore(() => local).read()).toEqual(choices);
});

test("without storage the choices last until the app is closed", () => {
  const store = createConversationStore(() => {
    throw new Error("blocked");
  });
  expect(store.read()).toEqual(noChoices);
  store.keep(choices);
  expect(store.read()).toEqual(choices);
});

test("the open place is there after the app was closed, until the conversation is over", () => {
  const local = storage();
  const store = createConversationStore(() => local);
  const reopened = () => createConversationStore(() => local).readPlace();
  expect(reopened()).toBeUndefined();
  for (const place of places.slice(1, -1)) {
    store.keepPlace(place);
    expect(reopened()).toEqual(place);
  }
  store.keepPlace({ part: "done" });
  expect(reopened(), "the end is no place to go on from").toBeUndefined();
  store.keepPlace({ part: "lines" });
  store.forgetPlace();
  expect(reopened()).toBeUndefined();
});

test.each(["lines", "done"] as const)(
  "that the lines were said is remembered after the app was closed, from the page %s",
  (part) => {
    const local = storage();
    const store = createConversationStore(() => local);
    store.keepPlace({ part: "learn", key: "nice-too" });
    store.forgetPlace();
    expect(store.hasSaidLines(), "Skip on the last line").toBe(false);
    store.keepPlace({ part });
    store.forgetPlace();
    expect(createConversationStore(() => local).hasSaidLines()).toBe(true);
  },
);

test("the first line is no place to go on from, because Start opens it", () => {
  const store = createConversationStore(() => storage());
  store.keepPlace({ part: "learn", key: "hello" });
  expect(store.readPlace()).toBeUndefined();
});

test("who starts again keeps the farthest place, until they come farther", () => {
  const local = storage();
  const store = createConversationStore(() => local);
  store.keepPlace({ part: "talk", key: "hello" });
  store.keepPlace({ part: "learn", key: "hello" });
  store.keepPlace({ part: "learn", key: "own-name" });
  expect(store.readPlace()).toEqual({ part: "talk", key: "hello" });
  store.keepPlace({ part: "talk", key: "own-name" });
  expect(store.readPlace()).toEqual({ part: "talk", key: "own-name" });
});

test("a practice that starts at the first line has its own place, until the lines are done", () => {
  const local = storage();
  const store = createConversationStore(() => local);
  const reopened = () => createConversationStore(() => local);
  store.keepPlace({ part: "talk", key: "own-name" });
  store.keepPlace({ part: "lines" });
  store.keepPlace({ part: "learn", key: "nice" });
  expect(reopened().readPractice(), "a step back is no practice").toBeUndefined();
  store.keepPlace({ part: "learn", key: "hello" });
  expect(reopened().readPractice(), "the first line opens anyway").toBeUndefined();
  store.keepPlace({ part: "learn", key: "own-name" });
  store.keepPlace({ part: "learn", key: "name" });
  store.keepPlace({ part: "learn", key: "ask-name" });
  store.keepPlace({ part: "learn", key: "hello" });
  expect(reopened().readPractice()).toEqual({ part: "learn", key: "name" });
  expect(reopened().readPlace()).toEqual({ part: "talk", key: "own-name" });
  store.keepPlace({ part: "lines" });
  expect(reopened().readPractice()).toBeUndefined();
  expect(reopened().readPlace()).toEqual({ part: "talk", key: "own-name" });
});

test("the first time through the lines is no practice, and the end forgets one", () => {
  const local = storage();
  const store = createConversationStore(() => local);
  store.keepPlace({ part: "learn", key: "hello" });
  store.keepPlace({ part: "learn", key: "name" });
  expect(store.readPractice()).toBeUndefined();
  for (const end of [() => store.forgetPlace(), () => store.keepPlace({ part: "done" })]) {
    store.keepPlace({ part: "talk", key: "hello" });
    store.keepPlace({ part: "learn", key: "hello" });
    store.keepPlace({ part: "learn", key: "own-name" });
    expect(store.readPractice()).toEqual({ part: "learn", key: "own-name" });
    end();
    expect([store.readPractice(), store.readPlace()]).toEqual([undefined, undefined]);
  }
});

test("without storage the place lasts until the app is closed, and an unknown one counts as nothing", () => {
  const blocked = createConversationStore(() => {
    throw new Error("blocked");
  });
  blocked.keepPlace({ part: "lines" });
  expect(blocked.readPlace()).toEqual({ part: "lines" });
  const local = storage();
  local.setItem(placeKey, "learn something-old");
  expect(createConversationStore(() => local).readPlace()).toBeUndefined();
});

test("storage that can be read and not written keeps the newest place until the app is closed", () => {
  const full = {
    ...storage(),
    setItem: () => {
      throw new Error("full");
    },
  };
  const store = createConversationStore(() => full);
  store.keepPlace({ part: "learn", key: "name" });
  store.keepPlace({ part: "lines" });
  expect(store.readPlace()).toEqual({ part: "lines" });
});

test("nothing is written while there is no place to keep", () => {
  const written: string[] = [];
  const store = createConversationStore(() => ({
    getItem: () => null,
    setItem: (key) => void written.push(key),
  }));
  store.keepPlace({ part: "learn", key: "hello" });
  store.forgetPlace();
  expect(written).toEqual([]);
});

test("the button back names the line, also after an answer took a line away", () => {
  expect([
    label({ part: "learn", key: "ask-name" }),
    label({ part: "talk", key: "own-name" }),
    label({ part: "lines" }),
    label({ part: "learn", key: "nice" }, "none"),
    label({ part: "learn", key: "own-work" }, "none"),
  ]).toEqual([
    "Go on from line 3",
    "Go on with Bee, line 3",
    "Go on to your lines",
    "Go on from line 8",
    "Go on",
  ]);
});

test("something else under the key counts as nothing", () => {
  expect([read("not json"), read('{"name":3}')]).toEqual([noChoices, noChoices]);
});

function label(place: Place, occupation?: string) {
  return goOnLabel(place, { occupation });
}

function read(kept: string) {
  return createConversationStore(() => storage(kept)).read();
}

function storage(kept?: string) {
  const values = new Map(kept === undefined ? [] : [[conversationKey, kept]]);
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  };
}
