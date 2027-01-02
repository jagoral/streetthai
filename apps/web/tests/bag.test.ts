import { expect, test } from "vitest";
import {
  actsWithBag,
  afterBagEvent,
  bagAtFirst,
  type BagActs,
  type BagEvent,
} from "../src/features/acts/bag.ts";
import { catalog } from "./talk-phone.ts";

const acts: BagActs = ["hops", "rocks", "comes", "is-given", "bows"];
const reach = (word: number): BagEvent => ({ type: "reach", acts, word });
const tap = (word: number): BagEvent => ({ type: "tap", acts, word });
const after = (...events: readonly BagEvent[]) => events.reduce(afterBagEvent, bagAtFirst);

test.each(["female", "male"] as const)(
  "each word of the gift moves the bag, in the words of a %s voice",
  async (voice) => {
    const found = await catalog.loadTalkLines(["brought-you-something", "thank-you#1"]);
    const gift = found.find("brought-you-something", voice)?.spoken;
    const thanks = found.find("thank-you#1", voice)?.spoken;
    expect(gift && actsWithBag("brought-you-something", gift)).toEqual(acts);
    expect(thanks && actsWithBag("thank-you#1", thanks)).toBeUndefined();
  },
);

test("the bag goes over the desk at “come” and not before", () => {
  const spots = [0, 1, 2, 3, 4].map((word) => after({ type: "begin" }, reach(word)).spot);
  expect(spots).toEqual(["yours", "yours", "hers", "hers", "hers"]);
});

test("a word acts once while the line is said, also when the voice tells of it twice or leaves one out", () => {
  expect(after(reach(1), reach(1), reach(0))).toEqual(after(reach(0), reach(1)));
  expect(after(reach(4))).toMatchObject({ spot: "hers", moving: "bows", acted: 5 });
});

test("a tap too early first ends the line, and a tap on “come” brings the bag once more", () => {
  expect(after(reach(0), tap(1))).toMatchObject({ spot: "hers", moving: "rocks", acted: 5 });
  const twice = after(reach(4), tap(2), tap(2));
  expect(twice).toMatchObject({ spot: "hers", moving: "comes-again" });
  expect(twice.moves).toBe(after(reach(4), tap(2)).moves + 1);
});

test("the line said once more begins on the side of the Learner", () => {
  expect(after(reach(4), { type: "begin" })).toMatchObject({ spot: "yours", acted: 0 });
});

test("half of the mango stays eaten when Ploy's voice begins again", () => {
  expect(after(reach(4), { type: "eat" })).toMatchObject({ spot: "eaten", moving: "is-eaten" });
  expect(after({ type: "eat" }, { type: "rest" })).toMatchObject({
    spot: "eaten",
    moving: undefined,
  });
});
