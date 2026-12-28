import type { TopicSummary } from "@streetthai/content";
import { expect, test } from "vitest";
import type { ListAccess } from "../src/billing/last-access.ts";
import { nextOnHome } from "../src/features/topics/next-phrase.ts";
import { pressAct, topicAct } from "../src/features/topics/topic-act.ts";
import { createPlaceStore, learnNext, type Places } from "../src/features/topics/places.ts";
import { mapStorage } from "./map-storage.ts";
import { topicCatalog } from "./topic-library.ts";

const { topics } = topicCatalog;
const greetings = ["how-much", "takeaway", "delicious"];
const everyFree = [...greetings, "pay-cash"];
const everyPhrase = [...everyFree, "pay-by-card", "split-bill"];
const free: ListAccess = { hasPaidAccess: false, passEndedAt: null };
const paid: ListAccess = { hasPaidAccess: true, passEndedAt: null };

test("a Topic where Learn does not stand can be learned next, from its first new phrase", () => {
  const act = {
    leadsTo: "learn",
    text: "Learn this next",
    next: "You start it today. “The Topic greetings” comes after that.",
    chosen: "You learn “The Topic first-days” now. “The Topic greetings” comes after that.",
    name: "Learn this next: The Topic first-days",
    opens: "pay-cash",
    begins: true,
    notOpened: [],
    isFinished: false,
    isAllFinished: false,
  };
  expect(actOf("first-days", [], free)).toEqual(act);
  expect(actOf("first-days", ["how-much"], free)).toEqual({
    ...act,
    next: "You start it today. “The Topic greetings” waits at phrase 2 and comes back after that.",
    chosen:
      "You learn “The Topic first-days” now. “The Topic greetings” waits at phrase 2 and comes back after that.",
  });
});

test("after the new phrases of today a Topic says that it comes after them", () => {
  const at = { topics, gate: "open", access: free, dayPart: "after" } as const;
  const topic = topicNamed("first-days");
  expect(topicAct({ ...at, topic, places: placesOf(["how-much"]) })).toMatchObject({
    next: "It comes after what you have learned today. “The Topic greetings” waits at phrase 2 and comes back after that.",
    chosen:
      "“The Topic first-days” comes next. “The Topic greetings” waits at phrase 2 and comes back after that.",
  });
});

test("before the first old phrases of today are done a Topic says that it comes after them", () => {
  const at = { topics, gate: "open", access: free, dayPart: "repeat" } as const;
  expect(topicAct({ ...at, topic: topicNamed("first-days"), places: placesOf([]) })).toMatchObject({
    next: expect.stringMatching(/^You start it today, after the phrases that you repeat\. /),
    chosen: expect.stringMatching(
      /^You learn “The Topic first-days” today, after the phrases that you repeat\. /,
    ),
  });
});

test("a Topic where Learn stands leads there and says what comes next", () => {
  expect(actOf("greetings", [], free)).toMatchObject({
    text: "Go to Learn",
    next: "Next: How much is this?",
    opens: "how-much",
  });
  expect(actOf("greetings", ["how-much"], free)).toEqual({
    leadsTo: "learn",
    text: "Go to Learn",
    next: "Next: I'll take it to go, please",
    name: "Go to Learn. Next: I'll take it to go, please",
    opens: "takeaway",
    begins: false,
    notOpened: [],
    isFinished: false,
    isAllFinished: false,
  });
});

test("a Topic lists what is still new for as long as a new phrase stands before an opened one", () => {
  expect(actOf("greetings", ["takeaway"], free)).toMatchObject({
    next: "Next: How much is this?",
    opens: "how-much",
    notOpened: [{ id: "how-much" }, { id: "delicious" }],
  });
  expect(actOf("greetings", ["takeaway", "delicious"], free)).toMatchObject({
    opens: "how-much",
    notOpened: [{ id: "how-much" }],
  });
  expect(actOf("greetings", ["takeaway", "how-much"], free)).toMatchObject({
    opens: "delicious",
    notOpened: [],
  });
});

test("a finished Topic leads to Learn and names the Topic that comes next there", () => {
  expect(actOf("greetings", greetings, free)).toEqual({
    leadsTo: "learn",
    text: "Go to Learn",
    next: "Next: The Topic first-days",
    name: "Go to Learn. Next: The Topic first-days",
    begins: false,
    opens: "pay-cash",
    repeat: {
      phrase: expect.objectContaining({ id: "how-much" }),
      text: "Repeat this Topic",
      name: "Repeat this Topic: How much is this?",
    },
    notOpened: [],
    isFinished: true,
    isAllFinished: false,
  });
  expect(actOf("first-days", everyFree, paid)).toMatchObject({
    next: "Next: The Topic shopping",
    opens: "pay-by-card",
  });
});

test("only “Learn this next” makes Learn go on with the Topic", () => {
  expect(begunBy("first-days", [])).toEqual(["Learn this next", "pay-cash"]);
  expect(begunBy("greetings", ["how-much"])).toEqual(["Go to Learn"]);
  expect(begunBy("greetings", greetings)).toEqual(["Go to Learn"]);
  expect(begunBy("greetings", everyFree)).toEqual(["Repeat this Topic"]);
});

test("after “Learn this next” Learn stands in that Topic, and the phrase there is still new", () => {
  const store = createPlaceStore(() => mapStorage());
  const act = topicAct({
    topic: topicNamed("first-days"),
    topics,
    gate: "open",
    access: free,
    places: store.read(),
  });
  pressAct(act, (phrase) => learnNext(store, phrase));
  const next = nextOnHome(topics, store.read(), false);
  expect([next?.topic.id, next?.phrase.id, next?.isRepeat]).toEqual([
    "first-days",
    "pay-cash",
    false,
  ]);
});

test("a Topic that a Build-up finished is not named as the next one, by itself or by another", () => {
  const places = { ...placesOf(["how-much", "takeaway"]), built: ["delicious"] };
  const topic = topicNamed("greetings");
  expect(topicAct({ topic, topics, gate: "open", access: free, places })?.next).toBe(
    "Next: The Topic first-days",
  );
  const shopping = topicNamed("shopping");
  const [first, ...others] = ["pay-cash", "pay-by-card", "split-bill"];
  const known = { ...placesOf(["how-much", "takeaway", ...others]), built: ["delicious"] };
  const act = topicAct({ topic: shopping, topics, gate: "open", access: paid, places: known });
  expect([act?.phrase.id, act?.next]).toEqual([first, "Next: The Topic first-days"]);
});

test("a finished Topic repeats when nothing new is left that the Learner may open", () => {
  const repeat = {
    leadsTo: "phrase",
    begins: false,
    text: "Repeat this Topic",
    name: "Repeat this Topic: How much is this?",
    opens: "how-much",
    notOpened: [],
    isFinished: true,
  };
  expect(actOf("greetings", everyFree, free)).toEqual({ ...repeat, isAllFinished: true });
  expect(actOf("greetings", everyPhrase, paid)).toEqual({ ...repeat, isAllFinished: true });
  expect(actOf("greetings", everyFree, undefined)).toEqual({ ...repeat, isAllFinished: false });
});

test("a locked Topic, and one with unknown access, have no way on here", () => {
  for (const gate of ["locked", "unknown"] as const) {
    const topic = topicNamed("shopping");
    expect(
      topicAct({ topic, topics, gate, access: free, places: placesOf(everyPhrase) }),
    ).toBeUndefined();
  }
});

test("Home repeats only when every phrase that the Learner may open was opened", () => {
  expect(isRepeat([], false)).toBe(false);
  expect(isRepeat(["pay-cash"], false)).toBe(false);
  expect(isRepeat(everyFree, false)).toBe(true);
  expect(isRepeat(everyFree, true)).toBe(false);
  expect(isRepeat(everyPhrase, true)).toBe(true);
});

function actOf(id: string, opened: readonly string[], access: ListAccess | undefined) {
  const act = topicAct({
    topic: topicNamed(id),
    topics,
    gate: "open",
    access,
    places: placesOf(opened),
  });
  if (act === undefined) return undefined;
  const { phrase, ...rest } = act;
  return { ...rest, opens: phrase.id };
}

function begunBy(id: string, opened: readonly string[]) {
  const begun: string[] = [];
  const topic = topicNamed(id);
  const act = topicAct({ topic, topics, gate: "open", access: free, places: placesOf(opened) });
  pressAct(act, (phrase) => begun.push(phrase.id));
  return [act?.text, ...begun];
}

function isRepeat(opened: readonly string[], hasPaidAccess: boolean): boolean | undefined {
  return nextOnHome(topics, placesOf(opened), hasPaidAccess)?.isRepeat;
}

function placesOf(opened: readonly string[]): Places {
  return { opened, recent: opened };
}

function topicNamed(id: string): TopicSummary {
  const topic = topics.find((candidate) => candidate.id === id);
  if (topic === undefined) throw new Error(`the library has no ${id}`);
  return topic;
}
