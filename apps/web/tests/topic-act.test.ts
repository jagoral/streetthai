import type { TopicSummary } from "@streetthai/content";
import { expect, test } from "vitest";
import type { ListAccess } from "../src/billing/last-access.ts";
import { nextOnHome } from "../src/features/topics/next-phrase.ts";
import { pressAct, topicAct } from "../src/features/topics/topic-act.ts";
import type { Places } from "../src/features/topics/places.ts";
import { topicCatalog } from "./topic-library.ts";

const { topics } = topicCatalog;
const greetings = ["how-much", "takeaway", "delicious"];
const everyFree = [...greetings, "pay-cash"];
const everyPhrase = [...everyFree, "pay-by-card", "split-bill"];
const free: ListAccess = { hasPaidAccess: false, passEndedAt: null };
const paid: ListAccess = { hasPaidAccess: true, passEndedAt: null };

test("Start opens the first phrase of a new Topic", () => {
  expect(actOf("greetings", [], free)).not.toHaveProperty("next");
  expect(actOf("greetings", ["pay-cash"], free)).toMatchObject({
    text: "Start",
    name: "Start: How much is this?",
    opens: "how-much",
  });
});

test("Continue opens the next new phrase of a Topic that was begun", () => {
  expect(actOf("greetings", ["how-much"], free)).toEqual({
    text: "Continue",
    next: "I'll take it to go, please",
    name: "Continue: I'll take it to go, please",
    opens: "takeaway",
    notOpened: [],
    isFinished: false,
    isAllFinished: false,
  });
});

test("a Topic lists what is still new for as long as a new phrase stands before an opened one", () => {
  expect(actOf("greetings", ["takeaway"], free)).toMatchObject({
    text: "Start",
    next: "How much is this?",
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

test("a finished Topic leads on to where Home goes on, by the name of that Topic", () => {
  expect(actOf("greetings", greetings, free)).toEqual({
    text: "Next: The Topic first-days",
    name: "Next: The Topic first-days",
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
    text: "Next: The Topic shopping",
    opens: "pay-by-card",
  });
});

test("a press on Start and on Continue begins the Topic, and the ways on from a finished one do not", () => {
  expect(begunBy([])).toEqual(["Start", "how-much"]);
  expect(begunBy(["how-much"])).toEqual(["Continue", "takeaway"]);
  expect(begunBy(greetings)).toEqual(["Next: The Topic first-days"]);
  expect(begunBy(everyFree)).toEqual(["Repeat this Topic"]);
});

test("a Topic that a Build-up finished is not named as the next one, by itself or by another", () => {
  const places = { ...placesOf(["how-much", "takeaway"]), built: ["delicious"] };
  const topic = topicNamed("greetings");
  expect(topicAct({ topic, topics, gate: "open", access: free, places })?.text).toBe(
    "Next: The Topic first-days",
  );
  const shopping = topicNamed("shopping");
  const [first, ...others] = ["pay-cash", "pay-by-card", "split-bill"];
  const known = { ...placesOf(["how-much", "takeaway", ...others]), built: ["delicious"] };
  const act = topicAct({ topic: shopping, topics, gate: "open", access: paid, places: known });
  expect([act?.phrase.id, act?.text]).toEqual([first, "Next: The Topic first-days"]);
});

test("a finished Topic repeats when nothing new is left that the Learner may open", () => {
  const repeat = {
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

function begunBy(opened: readonly string[]) {
  const begun: string[] = [];
  const topic = topicNamed("greetings");
  const act = topicAct({ topic, topics, gate: "open", access: free, places: placesOf(opened) });
  pressAct(act, ({ id }) => begun.push(id));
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
