import { expect, test } from "vitest";
import {
  actsWithMango,
  answerWithMango,
  afterTableEvent,
  emptyTable,
  thingAfter,
  type TableEvent,
} from "../src/features/acts/acts.ts";
import { catalog } from "./talk-phone.ts";

const acts = ["like", "a-lot", "nod"] as const;
const reach = (word: number): TableEvent => ({ type: "reach", acts, word });
const tap = (word: number): TableEvent => ({ type: "tap", acts, word });
const after = (...events: readonly TableEvent[]) => events.reduce(afterTableEvent, emptyTable);

test("“a lot” is 5, then 10, then 16, and then it begins again", () => {
  const piles = [1, 2, 3, 4].map((taps) =>
    after(
      { type: "begin" },
      reach(0),
      ...Array.from({ length: taps }, (_, at) => (at === 0 ? reach(1) : tap(1))),
    ),
  );
  expect(piles.map(({ pile }) => pile)).toEqual([5, 10, 16, 5]);
});

test("a word acts once while the line is said, also when the voice tells of it twice or leaves one out", () => {
  expect(after(reach(1), reach(1), reach(0))).toEqual(after(reach(0), reach(1)));
  expect(after(reach(2))).toMatchObject({ likes: 1, pile: 5, nods: 1, moving: "nod", acted: 3 });
});

test("a tap in the middle of the line ends what the line has begun, and then does its own word", () => {
  expect(after(reach(0), tap(1))).toMatchObject({ likes: 1, nods: 1, pile: 10, moving: "a-lot" });
  expect(after(reach(0), tap(1), reach(2))).toEqual(after(reach(0), tap(1)));
});

test("a word without an act stops what moves, and changes nothing else", () => {
  const event: TableEvent = { type: "tap", acts: ["a-lot", undefined], word: 1 };
  expect(after(event)).toMatchObject({ pile: 5, moving: undefined });
});

test("the line begins with an empty table", () => {
  expect(after(reach(2), tap(1), { type: "begin" })).toMatchObject({
    likes: 0,
    nods: 0,
    pile: 0,
    acted: 0,
    moving: undefined,
  });
});

test("only a line about the mango acts on the table, the same in both voices", async () => {
  const ids = ["like-it-a-lot", "yes-i-like-it", "like-thailand", "no-bag", "its-raining"];
  const { find } = await catalog.loadTalkLines(ids);
  const acting = ids.map((id) =>
    (["female", "male"] as const).map((voice) => {
      const line = find(id, voice);
      return line && actsWithMango(id, line.spoken);
    }),
  );
  const [loved, liked] = [
    ["like", "a-lot", "nod"],
    ["like", "nod"],
  ];
  const nobody = [undefined, undefined];
  expect(acting).toEqual([[loved, loved], [liked, liked], nobody, nobody, nobody]);
});

test("“not” sends the mango back, where it lies until the cat is told to like it", () => {
  const sentBack = after({ type: "answer", act: "not" });
  expect(sentBack).toMatchObject({ refusals: 1, likes: 0, moving: "not" });
  expect(after({ type: "answer", act: "not" }, { type: "rest" })).toEqual({
    ...sentBack,
    moving: undefined,
  });
  const then = after({ type: "answer", act: "not" }, { type: "begin" });
  expect(then).toMatchObject({ refusals: 1, moving: undefined });
});

test("the cat comes once, and whatever it is asked to do finds it there", () => {
  const came = after({ type: "arrive" });
  expect(came).toMatchObject({ isThere: true, moving: "arrive" });
  expect(after({ type: "arrive" }, { type: "arrive" })).toEqual(came);
  const events: readonly TableEvent[] = [
    { type: "begin" },
    { type: "answer", act: "not" },
    reach(0),
    tap(1),
  ];
  expect(events.map((event) => after(event).isThere)).toEqual([true, true, true, true]);
  expect(emptyTable.isThere).toBe(false);
});

test("only a line of somebody else about the mango is answered, with its one word", () => {
  const ids = ["dont-you-like-mango", "yes-i-have#1", "not-spicy", "its-raining", "what-a-pity"];
  expect(ids.map(answerWithMango)).toEqual(["not", undefined, undefined, undefined, undefined]);
});

test("at somebody's own place only a thing acts, and a word that needs an animal stays quiet", () => {
  expect(
    ["bottle-of-water#2", "its-raining#2", "too-spicy#2", "not-spicy"].map(thingAfter),
  ).toEqual(["glass-gets-ice", "umbrella-opens", "chilli-comes", "chilli-goes-back"]);
  expect(["there-yet#1", "eaten-already", "paid-already", "hello"].map(thingAfter)).toEqual([
    undefined,
    undefined,
    undefined,
    undefined,
  ]);
});

test("no rain falls after “The rain has stopped”", () => {
  expect(thingAfter("so-hot-today#2")).toBe("rain-falls");
  expect(thingAfter("rain-has-stopped")).toBeUndefined();
});
